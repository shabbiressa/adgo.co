import {NextRequest, NextResponse} from 'next/server';
import {z} from 'zod';
import {ADMIN_ROLES, isStaffRole, logAudit, requireAuth} from '@/lib/auth';
import {dbExec, dbGet, dbInsertIgnore, dbQuery} from '@/lib/db';
import {generateId} from '@/lib/crypto';

export async function GET(req: NextRequest) {
  const authResult = await requireAuth(req);
  if (authResult.error) return authResult.error;
  const {user, client} = authResult.ctx;

  if (isStaffRole(user.role)) {
    const clientId = req.nextUrl.searchParams.get('clientId');
    const approvals = clientId
      ? await dbQuery('SELECT * FROM approvals WHERE client_id = ? ORDER BY created_at DESC', [clientId])
      : await dbQuery(
          'SELECT a.*, c.business_name FROM approvals a LEFT JOIN clients c ON c.id = a.client_id ORDER BY a.created_at DESC LIMIT 150'
        );
    return NextResponse.json({approvals});
  }

  if (!client) return NextResponse.json({approvals: []});
  const approvals = await dbQuery('SELECT * FROM approvals WHERE client_id = ? ORDER BY created_at DESC', [
    client.id,
  ]);
  return NextResponse.json({approvals});
}

const createApprovalSchema = z.object({
  clientId: z.string().min(2),
  projectId: z.string().optional(),
  category: z.enum(['social_post', 'ad_creative', 'website_design', 'content_draft', 'other']),
  title: z.string().trim().min(2).max(200),
  description: z.string().trim().min(2).max(3000),
  assetUrl: z.string().max(2000000).optional(),
});

export async function POST(req: NextRequest) {
  const authResult = await requireAuth(req, ADMIN_ROLES);
  if (authResult.error) return authResult.error;

  const body = await req.json();
  const parsed = createApprovalSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({error: 'Valid client, category, title, and description are required.'}, {status: 400});
  }

  const now = new Date().toISOString();
  const id = generateId('apr');
  const history = [
    {
      action: 'submitted_for_approval',
      actor: authResult.ctx.user.full_name,
      timestamp: now,
      note: 'Sent to client for review.',
    },
  ];

  await dbExec(
    `INSERT INTO approvals (id, client_id, project_id, category, title, description, asset_url, status, history_json, created_by, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?, ?)`,
    [
      id,
      parsed.data.clientId,
      parsed.data.projectId || '',
      parsed.data.category,
      parsed.data.title,
      parsed.data.description,
      parsed.data.assetUrl || '',
      JSON.stringify(history),
      authResult.ctx.user.id,
      now,
      now,
    ]
  );

  const cli = await dbGet<{user_id: string}>('SELECT user_id FROM clients WHERE id = ?', [
    parsed.data.clientId,
  ]);
  if (cli) {
    await dbInsertIgnore(
      `notifications (id, user_id, client_id, type, title, body, link_url, is_read, idempotency_key, created_at)
       VALUES (?, ?, ?, 'approval_required', ?, ?, '/client/dashboard?tab=approvals', 0, ?, ?)`,
      [
        generateId('ntf'),
        cli.user_id,
        parsed.data.clientId,
        `Approval Required: ${parsed.data.title}`,
        `A new deliverable (${parsed.data.category.replace(/_/g, ' ')}) is ready for your review.`,
        `apr_req_${id}`,
        now,
      ]
    );
  }

  return NextResponse.json({ok: true, id});
}

const decideSchema = z.object({
  id: z.string().min(2),
  decision: z.enum(['approved', 'revision_requested']),
  feedback: z.string().trim().max(2000).optional(),
});

export async function PATCH(req: NextRequest) {
  const authResult = await requireAuth(req);
  if (authResult.error) return authResult.error;
  const {user, client} = authResult.ctx;

  const body = await req.json();
  const parsed = decideSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({error: 'Valid approval ID and decision are required.'}, {status: 400});
  }

  const approval = await dbGet<{
    id: string;
    client_id: string;
    title: string;
    history_json: string;
  }>('SELECT * FROM approvals WHERE id = ?', [parsed.data.id]);

  if (!approval) {
    return NextResponse.json({error: 'Deliverable not found.'}, {status: 404});
  }

  const allowed = isStaffRole(user.role) || (client && client.id === approval.client_id);
  if (!allowed) {
    return NextResponse.json({error: 'Forbidden'}, {status: 403});
  }

  const now = new Date().toISOString();
  const history = JSON.parse(approval.history_json || '[]') as Array<Record<string, unknown>>;
  history.push({
    action: parsed.data.decision,
    actor: user.full_name,
    timestamp: now,
    note: parsed.data.feedback || '',
  });

  await dbExec(
    'UPDATE approvals SET status = ?, client_feedback = ?, history_json = ?, updated_at = ? WHERE id = ?',
    [parsed.data.decision, parsed.data.feedback || '', JSON.stringify(history), now, approval.id]
  );

  await logAudit({
    actorId: user.id,
    actorEmail: user.email,
    action: `approval.${parsed.data.decision}`,
    targetType: 'approval',
    targetId: approval.id,
  });

  return NextResponse.json({ok: true});
}

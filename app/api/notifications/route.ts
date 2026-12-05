import {NextRequest, NextResponse} from 'next/server';
import {z} from 'zod';
import {ADMIN_ROLES, requireAuth} from '@/lib/auth';
import {dbExec, dbQuery} from '@/lib/db';
import {generateId} from '@/lib/crypto';

export async function GET(req: NextRequest) {
  const authResult = await requireAuth(req);
  if (authResult.error) return authResult.error;
  const notifications = await dbQuery(
    'SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 60',
    [authResult.ctx.user.id]
  );
  return NextResponse.json({notifications});
}

export async function PATCH(req: NextRequest) {
  const authResult = await requireAuth(req);
  if (authResult.error) return authResult.error;

  const {id, markAll} = await req.json();
  if (markAll) {
    await dbExec('UPDATE notifications SET is_read = 1 WHERE user_id = ?', [authResult.ctx.user.id]);
    return NextResponse.json({ok: true});
  }
  if (!id) return NextResponse.json({error: 'Notification ID required.'}, {status: 400});
  await dbExec('UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?', [
    id,
    authResult.ctx.user.id,
  ]);
  return NextResponse.json({ok: true});
}

const broadcastSchema = z.object({
  target: z.enum(['all_clients', 'selected_clients', 'team']),
  clientIds: z.array(z.string()).optional(),
  type: z.string().min(2),
  title: z.string().trim().min(2).max(200),
  body: z.string().trim().min(2).max(2000),
});

export async function POST(req: NextRequest) {
  const authResult = await requireAuth(req, ADMIN_ROLES);
  if (authResult.error) return authResult.error;

  const raw = await req.json();
  const parsed = broadcastSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({error: 'Invalid notification payload.'}, {status: 400});
  }

  const now = new Date().toISOString();
  let recipients: Array<{user_id: string; client_id?: string}> = [];

  if (parsed.data.target === 'all_clients') {
    recipients = await dbQuery<{user_id: string; client_id: string}>(
      "SELECT user_id, id as client_id FROM clients WHERE status = 'active'"
    );
  } else if (parsed.data.target === 'selected_clients' && parsed.data.clientIds?.length) {
    const all = await dbQuery<{user_id: string; client_id: string}>(
      'SELECT user_id, id as client_id FROM clients'
    );
    recipients = all.filter((c) => parsed.data.clientIds!.includes(c.client_id));
  } else if (parsed.data.target === 'team') {
    const staff = await dbQuery<{id: string}>("SELECT id FROM users WHERE role != 'client'");
    recipients = staff.map((s) => ({user_id: s.id}));
  }

  for (const r of recipients) {
    await dbExec(
      `INSERT INTO notifications (id, user_id, client_id, type, title, body, link_url, is_read, idempotency_key, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`,
      [
        generateId('ntf'),
        r.user_id,
        r.client_id || null,
        parsed.data.type,
        parsed.data.title,
        parsed.data.body,
        r.client_id ? '/client/dashboard?tab=notifications' : '/admin',
        `bcast_${r.user_id}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        now,
      ]
    );
  }

  return NextResponse.json({ok: true, sentCount: recipients.length});
}

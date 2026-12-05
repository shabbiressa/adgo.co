import {NextRequest, NextResponse} from 'next/server';
import {z} from 'zod';
import {ADMIN_ROLES, isStaffRole, requireAuth} from '@/lib/auth';
import {dbExec, dbQuery} from '@/lib/db';
import {generateId, generateShortCode} from '@/lib/crypto';

export async function GET(req: NextRequest) {
  const authResult = await requireAuth(req);
  if (authResult.error) return authResult.error;
  const {user, client} = authResult.ctx;

  if (isStaffRole(user.role)) {
    const tickets = await dbQuery(
      `SELECT t.*, cl.business_name, cl.full_name
       FROM support_tickets t LEFT JOIN clients cl ON cl.id = t.client_id
       ORDER BY t.created_at DESC LIMIT 200`
    );
    return NextResponse.json({tickets});
  }

  if (!client) return NextResponse.json({tickets: []});
  const tickets = await dbQuery(
    'SELECT * FROM support_tickets WHERE client_id = ? ORDER BY created_at DESC',
    [client.id]
  );
  return NextResponse.json({tickets});
}

const ticketSchema = z.object({
  clientId: z.string().optional(),
  subject: z.string().trim().min(3).max(200),
  description: z.string().trim().min(5).max(4000),
  category: z.string().trim().min(2).max(64).default('general'),
  priority: z.enum(['low', 'normal', 'high', 'urgent']).default('normal'),
  source: z.enum(['portal', 'ai_escalation', 'live_chat']).default('portal'),
});

export async function POST(req: NextRequest) {
  const authResult = await requireAuth(req);
  if (authResult.error) return authResult.error;
  const {user, client} = authResult.ctx;

  const body = await req.json();
  const parsed = ticketSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({error: 'Valid subject and description are required.'}, {status: 400});
  }

  const targetClientId = isStaffRole(user.role) ? parsed.data.clientId : client?.id;
  if (!targetClientId) {
    return NextResponse.json({error: 'Client profile required to open a ticket.'}, {status: 400});
  }

  const id = generateId('tkt');
  const ticketNumber = generateShortCode('TKT');
  const now = new Date().toISOString();

  await dbExec(
    `INSERT INTO support_tickets (id, ticket_number, client_id, subject, description, category, priority, status, source, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'open', ?, ?, ?)`,
    [
      id,
      ticketNumber,
      targetClientId,
      parsed.data.subject,
      parsed.data.description,
      parsed.data.category,
      parsed.data.priority,
      parsed.data.source,
      now,
      now,
    ]
  );

  return NextResponse.json({ok: true, id, ticketNumber});
}

export async function PATCH(req: NextRequest) {
  const authResult = await requireAuth(req, ADMIN_ROLES);
  if (authResult.error) return authResult.error;

  const {id, status, assignedAgentId} = await req.json();
  if (!id) return NextResponse.json({error: 'Ticket ID required.'}, {status: 400});

  await dbExec(
    'UPDATE support_tickets SET status = COALESCE(?, status), assigned_agent_id = COALESCE(?, assigned_agent_id), updated_at = ? WHERE id = ?',
    [status || null, assignedAgentId || null, new Date().toISOString(), id]
  );
  return NextResponse.json({ok: true});
}

import {NextRequest, NextResponse} from 'next/server';
import {z} from 'zod';
import {isStaffRole, requireAuth} from '@/lib/auth';
import {dbExec, dbGet, dbInsertIgnore, dbQuery} from '@/lib/db';
import {generateId} from '@/lib/crypto';

export async function GET(req: NextRequest) {
  const authResult = await requireAuth(req);
  if (authResult.error) return authResult.error;
  const {user, client} = authResult.ctx;

  if (isStaffRole(user.role)) {
    const clientId = req.nextUrl.searchParams.get('clientId');
    const conversations = await dbQuery(
      `SELECT cv.*, cl.business_name, cl.full_name, cl.email
       FROM conversations cv LEFT JOIN clients cl ON cl.id = cv.client_id
       ORDER BY cv.last_message_at DESC`
    );
    const messages = clientId
      ? await dbQuery(
          `SELECT m.* FROM messages m
           JOIN conversations cv ON cv.id = m.conversation_id
           WHERE cv.client_id = ? ORDER BY m.created_at ASC LIMIT 250`,
          [clientId]
        )
      : [];
    return NextResponse.json({conversations, messages});
  }

  if (!client) return NextResponse.json({conversation: null, messages: []});
  const conv = await dbGet<{id: string}>('SELECT * FROM conversations WHERE client_id = ?', [
    client.id,
  ]);
  if (!conv) return NextResponse.json({conversation: null, messages: []});

  await dbExec('UPDATE messages SET read_by_client = 1 WHERE conversation_id = ?', [conv.id]);
  const messages = await dbQuery(
    'SELECT * FROM messages WHERE conversation_id = ? ORDER BY created_at ASC LIMIT 250',
    [conv.id]
  );
  return NextResponse.json({conversation: conv, messages});
}

const msgSchema = z.object({
  clientId: z.string().optional(),
  body: z.string().trim().min(1).max(4000),
  attachmentUrl: z.string().max(2500000).optional(),
  attachmentName: z.string().max(255).optional(),
});

export async function POST(req: NextRequest) {
  const authResult = await requireAuth(req);
  if (authResult.error) return authResult.error;
  const {user, client} = authResult.ctx;

  const raw = await req.json();
  const parsed = msgSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({error: 'Message text is required.'}, {status: 400});
  }

  const targetClientId = isStaffRole(user.role) ? parsed.data.clientId : client?.id;
  if (!targetClientId) {
    return NextResponse.json({error: 'Target client conversation required.'}, {status: 400});
  }

  const now = new Date().toISOString();
  let conv = await dbGet<{id: string}>('SELECT id FROM conversations WHERE client_id = ?', [
    targetClientId,
  ]);
  if (!conv) {
    const convId = generateId('cnv');
    await dbExec(
      'INSERT INTO conversations (id, client_id, subject, last_message_at) VALUES (?, ?, ?, ?)',
      [convId, targetClientId, 'Direct Agency Workspace Channel', now]
    );
    conv = {id: convId};
  }

  const msgId = generateId('msg');
  const staff = isStaffRole(user.role);
  await dbExec(
    `INSERT INTO messages (id, conversation_id, sender_id, sender_role, sender_name, body, attachment_url, attachment_name, read_by_client, read_by_admin, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      msgId,
      conv.id,
      user.id,
      user.role,
      user.full_name,
      parsed.data.body,
      parsed.data.attachmentUrl || '',
      parsed.data.attachmentName || '',
      staff ? 0 : 1,
      staff ? 1 : 0,
      now,
    ]
  );
  await dbExec('UPDATE conversations SET last_message_at = ? WHERE id = ?', [now, conv.id]);

  if (staff) {
    const cli = await dbGet<{user_id: string}>('SELECT user_id FROM clients WHERE id = ?', [
      targetClientId,
    ]);
    if (cli) {
      await dbInsertIgnore(
        `notifications (id, user_id, client_id, type, title, body, link_url, is_read, idempotency_key, created_at)
         VALUES (?, ?, ?, 'project_update', ?, ?, '/client/dashboard?tab=messages', 0, ?, ?)`,
        [
          generateId('ntf'),
          cli.user_id,
          targetClientId,
          `New message from ${user.full_name}`,
          parsed.data.body.slice(0, 140),
          `msg_ntf_${msgId}`,
          now,
        ]
      );
    }
  }

  return NextResponse.json({ok: true, id: msgId});
}

import {NextRequest, NextResponse} from 'next/server';
import {z} from 'zod';
import {ADMIN_ROLES, getClientIp, logAudit, requireAuth} from '@/lib/auth';
import {dbExec, dbGet, dbQuery} from '@/lib/db';
import {generateId} from '@/lib/crypto';
import {
  isEmailTransportConfigured,
  resolveNotifyRecipients,
  sendLiveAgentAlertEmail,
  sendTestAlertEmail,
} from '@/lib/mailer';

export async function GET(req: NextRequest) {
  const authResult = await requireAuth(req, ADMIN_ROLES);
  if (authResult.error) return authResult.error;

  const sessionId = req.nextUrl.searchParams.get('sessionId');

  const sessions = await dbQuery(
    `SELECT id, visitor_name, visitor_email, visitor_whatsapp, page_url, status,
            assigned_agent_id, assigned_agent_name, escalation_reason, email_alert_sent,
            email_alert_status, unread_by_admin, last_message_at, created_at, updated_at
     FROM live_chat_sessions
     ORDER BY
       CASE status
         WHEN 'waiting_agent' THEN 0
         WHEN 'agent_active' THEN 1
         WHEN 'ai' THEN 2
         ELSE 3
       END ASC,
       last_message_at DESC
     LIMIT 100`
  );

  let messages: Array<Record<string, unknown>> = [];
  if (sessionId) {
    await dbExec('UPDATE live_chat_sessions SET unread_by_admin = 0 WHERE id = ?', [sessionId]);
    messages = await dbQuery(
      'SELECT id, session_id, sender_type, sender_name, body, created_at FROM live_chat_messages WHERE session_id = ? ORDER BY created_at ASC LIMIT 250',
      [sessionId]
    );
  }

  const notifyRecipients = await resolveNotifyRecipients();

  return NextResponse.json({
    sessions,
    messages,
    emailConfigured: isEmailTransportConfigured(),
    notifyRecipients,
  });
}

const adminActionSchema = z.object({
  action: z.enum(['join', 'reply', 'resolve', 'reopen_ai', 'test_email', 'resend_email']),
  sessionId: z.string().optional(),
  body: z.string().trim().max(4000).optional(),
  recipientEmail: z.string().trim().optional(),
});

export async function POST(req: NextRequest) {
  const authResult = await requireAuth(req, ADMIN_ROLES);
  if (authResult.error) return authResult.error;

  const {user} = authResult.ctx;
  const raw = await req.json();
  const parsed = adminActionSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({error: 'Invalid live chat action.'}, {status: 400});
  }

  const {action, sessionId, body, recipientEmail} = parsed.data;
  const now = new Date().toISOString();

  if (action === 'test_email') {
    const res = await sendTestAlertEmail(recipientEmail);
    return NextResponse.json(res, {status: res.sent ? 200 : 400});
  }

  if (!sessionId) {
    return NextResponse.json({error: 'sessionId is required.'}, {status: 400});
  }

  const session = await dbGet<{
    id: string;
    visitor_name: string | null;
    visitor_email: string | null;
    visitor_whatsapp: string | null;
    page_url: string | null;
    escalation_reason: string | null;
    status: string;
    assigned_agent_id: string | null;
  }>('SELECT * FROM live_chat_sessions WHERE id = ?', [sessionId]);

  if (!session) {
    return NextResponse.json({error: 'Live chat session not found.'}, {status: 404});
  }

  if (action === 'join') {
    await dbExec(
      `UPDATE live_chat_sessions
       SET status = 'agent_active', assigned_agent_id = ?, assigned_agent_name = ?, unread_by_admin = 0, updated_at = ?
       WHERE id = ?`,
      [user.id, user.full_name, now, session.id]
    );
    await dbExec(
      `INSERT INTO live_chat_messages (id, session_id, sender_type, sender_name, body, created_at)
       VALUES (?, ?, 'system', 'Live Desk', ?, ?)`,
      [generateId('lcm'), session.id, `${user.full_name} joined the live chat.`, now]
    );
    await logAudit({
      actorId: user.id,
      actorEmail: user.email,
      action: 'JOIN_LIVE_CHAT',
      targetType: 'live_chat_session',
      targetId: session.id,
      ipAddress: getClientIp(req),
    });
  } else if (action === 'reply') {
    if (!body) {
      return NextResponse.json({error: 'Reply message cannot be empty.'}, {status: 400});
    }
    if (session.status !== 'agent_active') {
      await dbExec(
        `UPDATE live_chat_sessions
         SET status = 'agent_active', assigned_agent_id = ?, assigned_agent_name = ?, unread_by_admin = 0, last_message_at = ?, updated_at = ?
         WHERE id = ?`,
        [user.id, user.full_name, now, now, session.id]
      );
      await dbExec(
        `INSERT INTO live_chat_messages (id, session_id, sender_type, sender_name, body, created_at)
         VALUES (?, ?, 'system', 'Live Desk', ?, ?)`,
        [generateId('lcm'), session.id, `${user.full_name} joined the live chat.`, now]
      );
    } else {
      await dbExec(
        'UPDATE live_chat_sessions SET unread_by_admin = 0, last_message_at = ?, updated_at = ? WHERE id = ?',
        [now, now, session.id]
      );
    }
    await dbExec(
      `INSERT INTO live_chat_messages (id, session_id, sender_type, sender_name, body, created_at)
       VALUES (?, ?, 'agent', ?, ?, ?)`,
      [generateId('lcm'), session.id, user.full_name, body, now]
    );
  } else if (action === 'resolve') {
    await dbExec(
      `UPDATE live_chat_sessions SET status = 'resolved', unread_by_admin = 0, updated_at = ? WHERE id = ?`,
      [now, session.id]
    );
    await dbExec(
      `INSERT INTO live_chat_messages (id, session_id, sender_type, sender_name, body, created_at)
       VALUES (?, ?, 'system', 'Live Desk', ?, ?)`,
      [generateId('lcm'), session.id, `Conversation marked resolved by ${user.full_name}.`, now]
    );
  } else if (action === 'reopen_ai') {
    await dbExec(
      `UPDATE live_chat_sessions SET status = 'ai', assigned_agent_id = NULL, assigned_agent_name = NULL, unread_by_admin = 0, updated_at = ? WHERE id = ?`,
      [now, session.id]
    );
    await dbExec(
      `INSERT INTO live_chat_messages (id, session_id, sender_type, sender_name, body, created_at)
       VALUES (?, ?, 'system', 'Live Desk', 'AI Assistant resumed control of this chat.', ?)`,
      [generateId('lcm'), session.id, now]
    );
  } else if (action === 'resend_email') {
    const msgs = await dbQuery<{
      sender_type: string;
      sender_name: string;
      body: string;
      created_at: string;
    }>(
      'SELECT sender_type, sender_name, body, created_at FROM live_chat_messages WHERE session_id = ? ORDER BY created_at ASC LIMIT 20',
      [session.id]
    );
    const originHeader = req.headers.get('origin') || `${req.nextUrl.protocol}//${req.nextUrl.host}`;
    const mailRes = await sendLiveAgentAlertEmail({
      sessionId: session.id,
      visitorName: session.visitor_name || 'Website Visitor',
      visitorEmail: session.visitor_email || '',
      visitorWhatsapp: session.visitor_whatsapp || '',
      pageUrl: session.page_url || '/',
      reason: session.escalation_reason || 'Manual resend from Super Admin',
      recentTranscript: msgs,
      appOrigin: originHeader,
    });
    await dbExec(
      'UPDATE live_chat_sessions SET email_alert_sent = ?, email_alert_status = ?, updated_at = ? WHERE id = ?',
      [mailRes.sent ? 1 : 0, mailRes.status, now, session.id]
    );
    return NextResponse.json({ok: mailRes.sent, mailResult: mailRes});
  }

  const messages = await dbQuery(
    'SELECT id, session_id, sender_type, sender_name, body, created_at FROM live_chat_messages WHERE session_id = ? ORDER BY created_at ASC LIMIT 250',
    [session.id]
  );

  return NextResponse.json({ok: true, messages});
}

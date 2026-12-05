import {NextRequest, NextResponse} from 'next/server';
import {z} from 'zod';
import {dbExec, dbGet, dbInsertIgnore, dbQuery} from '@/lib/db';
import {generateId, verifyHashedToken} from '@/lib/crypto';
import {sendLiveAgentAlertEmail} from '@/lib/mailer';

const escalateSchema = z.object({
  sessionId: z.string().min(4),
  visitorName: z.string().trim().min(1, 'Name is required').max(120),
  visitorEmail: z.string().trim().email('Valid email required').max(200),
  visitorWhatsapp: z.string().trim().max(64).optional(),
  reason: z.string().trim().max(500).optional(),
  pageUrl: z.string().max(255).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const visitorToken = req.headers.get('x-visitor-token') || '';
    const raw = await req.json();
    const parsed = escalateSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        {error: parsed.error.issues[0]?.message || 'Please enter your name and valid email.'},
        {status: 400}
      );
    }

    const {sessionId, visitorName, visitorEmail, visitorWhatsapp, reason, pageUrl} = parsed.data;
    const session = await dbGet<{
      id: string;
      visitor_token_hash: string;
      status: string;
      page_url: string | null;
    }>('SELECT * FROM live_chat_sessions WHERE id = ?', [sessionId]);

    if (!session || !verifyHashedToken(visitorToken, session.visitor_token_hash)) {
      return NextResponse.json({error: 'Unauthorized chat session.'}, {status: 403});
    }

    const now = new Date().toISOString();
    const cleanPage = pageUrl || session.page_url || '/';
    const cleanReason = reason || 'Visitor requested a live ADGO specialist.';

    const recentMessages = await dbQuery<{
      sender_type: string;
      sender_name: string;
      body: string;
      created_at: string;
    }>(
      'SELECT sender_type, sender_name, body, created_at FROM live_chat_messages WHERE session_id = ? ORDER BY created_at ASC LIMIT 20',
      [session.id]
    );

    const originHeader = req.headers.get('origin') || `${req.nextUrl.protocol}//${req.nextUrl.host}`;
    const mailResult = await sendLiveAgentAlertEmail({
      sessionId: session.id,
      visitorName,
      visitorEmail,
      visitorWhatsapp: visitorWhatsapp || '',
      pageUrl: cleanPage,
      reason: cleanReason,
      recentTranscript: recentMessages,
      appOrigin: originHeader,
    });

    await dbExec(
      `UPDATE live_chat_sessions SET
        visitor_name = ?, visitor_email = ?, visitor_whatsapp = ?, page_url = ?,
        escalation_reason = ?, status = CASE WHEN status = 'agent_active' THEN 'agent_active' ELSE 'waiting_agent' END,
        email_alert_sent = ?, email_alert_status = ?, unread_by_admin = unread_by_admin + 1,
        last_message_at = ?, updated_at = ?
       WHERE id = ?`,
      [
        visitorName,
        visitorEmail,
        visitorWhatsapp || '',
        cleanPage,
        cleanReason,
        mailResult.sent ? 1 : 0,
        mailResult.status,
        now,
        now,
        session.id,
      ]
    );

    const statusMsg = mailResult.sent
      ? `Live agent requested by ${visitorName}. Notification sent to ADGO team (${mailResult.recipient}) — stay in this window, an agent will join shortly.`
      : `Live agent requested by ${visitorName}. Your session is now queued in Super Admin Live Chat Desk — stay in this window and a specialist will join shortly.`;

    await dbExec(
      `INSERT INTO live_chat_messages (id, session_id, sender_type, sender_name, body, created_at)
       VALUES (?, ?, 'system', 'Live Desk Router', ?, ?)`,
      [generateId('lcm'), session.id, statusMsg, now]
    );

    const staffUsers = await dbQuery<{id: string}>(
      "SELECT id FROM users WHERE role IN ('super_admin', 'admin', 'support_agent') AND status = 'active'"
    );
    for (const staff of staffUsers) {
      await dbInsertIgnore(
        `notifications (id, user_id, client_id, type, title, body, link_url, is_read, idempotency_key, created_at)
         VALUES (?, ?, NULL, 'announcement', ?, ?, ?, 0, ?, ?)`,
        [
          generateId('ntf'),
          staff.id,
          `Live Chat Request: ${visitorName}`,
          `${visitorEmail}${visitorWhatsapp ? ` · ${visitorWhatsapp}` : ''} — "${cleanReason}"`,
          `/admin?tab=live-chat&session=${session.id}`,
          `lch_${staff.id}_${session.id}_${now.slice(0, 16)}`,
          now,
        ]
      );
    }

    await dbExec(
      `INSERT INTO leads (id, name, email, whatsapp, service_interest, source, message, status, created_at)
       VALUES (?, ?, ?, ?, 'Live Chat Consultation', 'live_chat_handoff', ?, 'new', ?)`,
      [generateId('lead'), visitorName, visitorEmail, visitorWhatsapp || '', cleanReason, now]
    );

    const updatedSession = await dbGet<{
      id: string;
      visitor_name: string | null;
      visitor_email: string | null;
      visitor_whatsapp: string | null;
      status: string;
      assigned_agent_name: string | null;
      email_alert_sent: number;
      last_message_at: string;
    }>('SELECT * FROM live_chat_sessions WHERE id = ?', [session.id]);

    const messages = await dbQuery(
      'SELECT id, session_id, sender_type, sender_name, body, created_at FROM live_chat_messages WHERE session_id = ? ORDER BY created_at ASC LIMIT 200',
      [session.id]
    );

    return NextResponse.json({
      ok: true,
      emailSent: mailResult.sent,
      emailRecipient: mailResult.recipient,
      emailStatus: mailResult.status,
      session: updatedSession
        ? {
            id: updatedSession.id,
            visitorName: updatedSession.visitor_name,
            visitorEmail: updatedSession.visitor_email,
            visitorWhatsapp: updatedSession.visitor_whatsapp,
            status: updatedSession.status,
            assignedAgentName: updatedSession.assigned_agent_name,
            emailAlertSent: Boolean(updatedSession.email_alert_sent),
            lastMessageAt: updatedSession.last_message_at,
          }
        : null,
      messages,
    });
  } catch (err) {
    console.error('Live chat escalation error:', err);
    return NextResponse.json({error: 'Unable to escalate chat session.'}, {status: 500});
  }
}

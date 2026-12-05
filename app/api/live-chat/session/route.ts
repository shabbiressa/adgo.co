import {NextRequest, NextResponse} from 'next/server';
import {z} from 'zod';
import {dbExec, dbGet, dbQuery} from '@/lib/db';
import {generateId, generateVisitorToken, hashToken, verifyHashedToken} from '@/lib/crypto';
import {getSiteConfig} from '@/lib/workflows';

const createSchema = z.object({
  sessionId: z.string().optional(),
  visitorToken: z.string().optional(),
  visitorName: z.string().max(120).optional(),
  visitorEmail: z.string().max(200).optional(),
  visitorWhatsapp: z.string().max(64).optional(),
  pageUrl: z.string().max(255).optional(),
});

export async function GET(req: NextRequest) {
  const sessionId = req.nextUrl.searchParams.get('sessionId');
  const visitorToken = req.headers.get('x-visitor-token') || '';
  if (!sessionId || !visitorToken) {
    return NextResponse.json({error: 'Session credentials required.'}, {status: 401});
  }

  const session = await dbGet<{
    id: string;
    visitor_token_hash: string;
    visitor_name: string | null;
    visitor_email: string | null;
    visitor_whatsapp: string | null;
    page_url: string | null;
    status: string;
    assigned_agent_name: string | null;
    email_alert_sent: number;
    last_message_at: string;
    updated_at: string;
  }>('SELECT * FROM live_chat_sessions WHERE id = ?', [sessionId]);

  if (!session || !verifyHashedToken(visitorToken, session.visitor_token_hash)) {
    return NextResponse.json({error: 'Invalid or expired chat session.'}, {status: 403});
  }

  const messages = await dbQuery(
    'SELECT id, session_id, sender_type, sender_name, body, created_at FROM live_chat_messages WHERE session_id = ? ORDER BY created_at ASC LIMIT 200',
    [session.id]
  );

  return NextResponse.json({
    session: {
      id: session.id,
      visitorName: session.visitor_name,
      visitorEmail: session.visitor_email,
      visitorWhatsapp: session.visitor_whatsapp,
      status: session.status,
      assignedAgentName: session.assigned_agent_name,
      emailAlertSent: Boolean(session.email_alert_sent),
      lastMessageAt: session.last_message_at,
    },
    messages,
  });
}

export async function POST(req: NextRequest) {
  try {
    const raw = await req.json();
    const parsed = createSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json({error: 'Invalid session request.'}, {status: 400});
    }

    const {sessionId, visitorToken, visitorName, visitorEmail, visitorWhatsapp, pageUrl} = parsed.data;

    if (sessionId && visitorToken) {
      const existing = await dbGet<{
        id: string;
        visitor_token_hash: string;
        visitor_name: string | null;
        visitor_email: string | null;
        visitor_whatsapp: string | null;
        status: string;
        assigned_agent_name: string | null;
        email_alert_sent: number;
        last_message_at: string;
      }>('SELECT * FROM live_chat_sessions WHERE id = ?', [sessionId]);

      if (existing && verifyHashedToken(visitorToken, existing.visitor_token_hash)) {
        const messages = await dbQuery(
          'SELECT id, session_id, sender_type, sender_name, body, created_at FROM live_chat_messages WHERE session_id = ? ORDER BY created_at ASC LIMIT 200',
          [existing.id]
        );
        return NextResponse.json({
          sessionId: existing.id,
          visitorToken,
          session: {
            id: existing.id,
            visitorName: existing.visitor_name,
            visitorEmail: existing.visitor_email,
            visitorWhatsapp: existing.visitor_whatsapp,
            status: existing.status,
            assignedAgentName: existing.assigned_agent_name,
            emailAlertSent: Boolean(existing.email_alert_sent),
            lastMessageAt: existing.last_message_at,
          },
          messages,
        });
      }
    }

    const now = new Date().toISOString();
    const newSessionId = generateId('lcs');
    const newToken = generateVisitorToken();
    const tokenHash = hashToken(newToken);
    const siteConfig = await getSiteConfig();

    await dbExec(
      `INSERT INTO live_chat_sessions (
        id, visitor_token_hash, visitor_name, visitor_email, visitor_whatsapp, page_url,
        status, unread_by_admin, email_alert_sent, last_message_at, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, 'ai', 0, 0, ?, ?, ?)`,
      [
        newSessionId,
        tokenHash,
        visitorName || 'Website Visitor',
        visitorEmail || '',
        visitorWhatsapp || '',
        pageUrl || '/',
        now,
        now,
        now,
      ]
    );

    const greeting = `Assalam-o-Alaikum & welcome to ${String(
      siteConfig.brandName || 'ADGO Digital'
    )}. Ask anything about our SEO, Paid Ads, Custom Websites, AI Voice Agents, packages, or onboarding—or click "Live Agent" anytime to connect directly with our team.`;

    await dbExec(
      `INSERT INTO live_chat_messages (id, session_id, sender_type, sender_name, body, created_at)
       VALUES (?, ?, 'ai', 'ADGO AI Assistant', ?, ?)`,
      [generateId('lcm'), newSessionId, greeting, now]
    );

    const messages = await dbQuery(
      'SELECT id, session_id, sender_type, sender_name, body, created_at FROM live_chat_messages WHERE session_id = ? ORDER BY created_at ASC',
      [newSessionId]
    );

    return NextResponse.json({
      sessionId: newSessionId,
      visitorToken: newToken,
      session: {
        id: newSessionId,
        visitorName: visitorName || 'Website Visitor',
        visitorEmail: visitorEmail || '',
        visitorWhatsapp: visitorWhatsapp || '',
        status: 'ai',
        assignedAgentName: null,
        emailAlertSent: false,
        lastMessageAt: now,
      },
      messages,
    });
  } catch (err) {
    console.error('Live chat session init error:', err);
    return NextResponse.json({error: 'Unable to initialize chat session.'}, {status: 500});
  }
}

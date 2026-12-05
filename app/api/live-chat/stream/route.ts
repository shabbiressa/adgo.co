import {NextRequest} from 'next/server';
import {dbGet, dbQuery} from '@/lib/db';
import {verifyHashedToken} from '@/lib/crypto';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const sessionId = req.nextUrl.searchParams.get('sessionId') || '';
  const visitorToken = req.headers.get('x-visitor-token') || '';

  if (!sessionId || !visitorToken) {
    return new Response('Missing session credentials', {status: 401});
  }

  const session = await dbGet<{id: string; visitor_token_hash: string}>(
    'SELECT id, visitor_token_hash FROM live_chat_sessions WHERE id = ?',
    [sessionId]
  );

  if (!session || !verifyHashedToken(visitorToken, session.visitor_token_hash)) {
    return new Response('Unauthorized', {status: 403});
  }

  const encoder = new TextEncoder();
  let closed = false;

  const stream = new ReadableStream({
    async start(controller) {
      let lastSignature = '';

      const pushSnapshot = async () => {
        if (closed) return;
        const curr = await dbGet<{
          id: string;
          visitor_name: string | null;
          status: string;
          assigned_agent_name: string | null;
          email_alert_sent: number;
          updated_at: string;
        }>(
          'SELECT id, visitor_name, status, assigned_agent_name, email_alert_sent, updated_at FROM live_chat_sessions WHERE id = ?',
          [sessionId]
        );
        const messages = await dbQuery<{id: string}>(
          'SELECT id, session_id, sender_type, sender_name, body, created_at FROM live_chat_messages WHERE session_id = ? ORDER BY created_at ASC LIMIT 200',
          [sessionId]
        );
        const signature = `${curr?.status}:${curr?.assigned_agent_name}:${curr?.updated_at}:${messages.length}`;
        if (signature !== lastSignature) {
          lastSignature = signature;
          const payload = JSON.stringify({
            session: curr
              ? {
                  id: curr.id,
                  visitorName: curr.visitor_name,
                  status: curr.status,
                  assignedAgentName: curr.assigned_agent_name,
                  emailAlertSent: Boolean(curr.email_alert_sent),
                }
              : null,
            messages,
          });
          controller.enqueue(encoder.encode(`data: ${payload}\n\n`));
        }
      };

      try {
        await pushSnapshot();
      } catch {
        // ignore transient read error
      }

      const pollTimer = setInterval(async () => {
        if (closed) return;
        try {
          await pushSnapshot();
        } catch {
          // ignore
        }
      }, 1500);

      const keepAliveTimer = setInterval(() => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(`: ping ${Date.now()}\n\n`));
        } catch {
          // closed
        }
      }, 15000);

      req.signal.addEventListener('abort', () => {
        closed = true;
        clearInterval(pollTimer);
        clearInterval(keepAliveTimer);
        try {
          controller.close();
        } catch {
          // already closed
        }
      });
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  });
}

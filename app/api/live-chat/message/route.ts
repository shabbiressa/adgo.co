import {NextRequest, NextResponse} from 'next/server';
import {GoogleGenAI, Type} from '@google/genai';
import {z} from 'zod';
import {dbExec, dbGet, dbQuery} from '@/lib/db';
import {generateId, verifyHashedToken} from '@/lib/crypto';
import {buildSiteKnowledgeContext} from '@/lib/ai-knowledge';
import {generateBuiltInSiteReply} from '@/lib/local-assistant';

const msgSchema = z.object({
  sessionId: z.string().min(4),
  message: z.string().trim().min(1).max(3000),
  pageUrl: z.string().max(255).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const visitorToken = req.headers.get('x-visitor-token') || '';
    const raw = await req.json();
    const parsed = msgSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json({error: 'Message text and sessionId are required.'}, {status: 400});
    }

    const {sessionId, message, pageUrl} = parsed.data;
    const session = await dbGet<{
      id: string;
      visitor_token_hash: string;
      visitor_name: string | null;
      status: string;
      assigned_agent_name: string | null;
      unread_by_admin: number;
    }>('SELECT * FROM live_chat_sessions WHERE id = ?', [sessionId]);

    if (!session || !verifyHashedToken(visitorToken, session.visitor_token_hash)) {
      return NextResponse.json({error: 'Unauthorized chat session.'}, {status: 403});
    }

    const now = new Date().toISOString();
    await dbExec(
      `INSERT INTO live_chat_messages (id, session_id, sender_type, sender_name, body, created_at)
       VALUES (?, ?, 'visitor', ?, ?, ?)`,
      [generateId('lcm'), session.id, session.visitor_name || 'Visitor', message, now]
    );

    if (session.status === 'waiting_agent' || session.status === 'agent_active') {
      await dbExec(
        'UPDATE live_chat_sessions SET unread_by_admin = unread_by_admin + 1, page_url = COALESCE(?, page_url), last_message_at = ?, updated_at = ? WHERE id = ?',
        [pageUrl || null, now, now, session.id]
      );

      const messages = await dbQuery(
        'SELECT id, session_id, sender_type, sender_name, body, created_at FROM live_chat_messages WHERE session_id = ? ORDER BY created_at ASC LIMIT 200',
        [session.id]
      );
      return NextResponse.json({
        status: session.status,
        handoffSuggested: false,
        messages,
      });
    }

    let handoffSuggested = false;
    let handoffReason = '';
    let aiReply = '';

    if (!process.env.GEMINI_API_KEY) {
      const builtIn = await generateBuiltInSiteReply(message);
      aiReply = builtIn.reply;
      handoffSuggested = builtIn.handoffSuggested;
      handoffReason = builtIn.handoffReason;
    } else {
      try {
        const ai = new GoogleGenAI({
          apiKey: process.env.GEMINI_API_KEY,
          httpOptions: {
            headers: {
              'User-Agent': 'aistudio-build',
            },
          },
        });

        const [{knowledgePrompt}, pastMessages] = await Promise.all([
          buildSiteKnowledgeContext(),
          dbQuery<{sender_type: string; body: string}>(
            'SELECT sender_type, body FROM live_chat_messages WHERE session_id = ? ORDER BY created_at ASC LIMIT 24',
            [session.id]
          ),
        ]);

        const requestHumanTool = {
          name: 'suggest_live_agent_handoff',
          description:
            'Call this tool whenever the visitor asks to speak with a human, live agent, team member, sales representative, or requests custom negotiation/support escalation.',
          parameters: {
            type: Type.OBJECT,
            properties: {
              reason: {type: Type.STRING, description: 'Short summary of why the user wants a live agent.'},
            },
            required: ['reason'],
          },
        };

        const systemInstruction = `You are the official ADGO Digital Website Chat Assistant.
Your answers must strictly rely on the live ADGO Digital Knowledge Base below.

${knowledgePrompt}

BEHAVIOR RULES:
1. Answer visitor questions accurately about ADGO Digital's services, packages, pricing, installments (50% advance / 50% day 14), AI Voice Agent, portfolio, team, Islamabad office, WhatsApp (+92 333 6660781), onboarding (/onboarding), and client portal.
2. Language matching: Reply in the same language/style the user writes in (English, Roman Urdu, or Urdu).
3. Keep answers clear, structured, concise (under 140 words unless detailed pricing/deliverables are asked), and cite exact page paths like /pricing, /voice-agent, /onboarding, /services, or /contact when helpful.
4. Never invent metrics, discounts, unverified client names, or services outside the knowledge base.
5. If the user asks to talk to a live agent / human / real person / support representative, call suggest_live_agent_handoff and reassure them they can enter their name/email/WhatsApp in the Live Agent card to immediately notify the ADGO team via Gmail and connect right inside this chat.`;

        const contents = pastMessages
          .filter((m) => m.sender_type === 'visitor' || m.sender_type === 'ai')
          .slice(-12)
          .map((m) => ({
            role: m.sender_type === 'ai' ? 'model' : 'user',
            parts: [{text: m.body}],
          }));

        const aiRes = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents,
          config: {
            systemInstruction,
            tools: [{functionDeclarations: [requestHumanTool]}],
          },
        });

        if (aiRes.functionCalls && aiRes.functionCalls.length > 0) {
          const fc = aiRes.functionCalls[0];
          if (fc.name === 'suggest_live_agent_handoff') {
            handoffSuggested = true;
            handoffReason = String((fc.args as Record<string, unknown>)?.reason || '');
          }
        }

        aiReply =
          (aiRes.text || '').trim() ||
          (handoffSuggested
            ? 'Bilkul — main aapko abhi ADGO Digital ke Live Agent se connect kar sakta hoon. Live Agent form mein apna naam aur email/WhatsApp submit karein taake hamari team ko foran alert mile aur wo isi chat mein join karein.'
            : 'I can help with ADGO Digital services, pricing packages, AI Voice Agents, or onboarding. What would you like to explore?');
      } catch (geminiErr) {
        console.warn('Gemini unavailable, using built-in ADGO knowledge engine:', geminiErr);
        const builtIn = await generateBuiltInSiteReply(message);
        aiReply = builtIn.reply;
        handoffSuggested = builtIn.handoffSuggested;
        handoffReason = builtIn.handoffReason;
      }
    }

    const aiNow = new Date().toISOString();
    await dbExec(
      `INSERT INTO live_chat_messages (id, session_id, sender_type, sender_name, body, created_at)
       VALUES (?, ?, 'ai', 'ADGO AI Assistant', ?, ?)`,
      [generateId('lcm'), session.id, aiReply, aiNow]
    );

    const nextStatus = session.status === 'resolved' ? 'ai' : session.status;
    await dbExec(
      'UPDATE live_chat_sessions SET status = ?, page_url = COALESCE(?, page_url), last_message_at = ?, updated_at = ? WHERE id = ?',
      [nextStatus, pageUrl || null, aiNow, aiNow, session.id]
    );

    const messages = await dbQuery(
      'SELECT id, session_id, sender_type, sender_name, body, created_at FROM live_chat_messages WHERE session_id = ? ORDER BY created_at ASC LIMIT 200',
      [session.id]
    );

    return NextResponse.json({
      status: nextStatus,
      handoffSuggested,
      handoffReason,
      messages,
    });
  } catch (err) {
    console.error('Live chat AI message error:', err);
    return NextResponse.json(
      {error: err instanceof Error ? err.message : 'Unable to send chat message.'},
      {status: 500}
    );
  }
}

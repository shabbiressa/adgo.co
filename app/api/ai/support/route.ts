import {NextRequest, NextResponse} from 'next/server';
import {GoogleGenAI, Type} from '@google/genai';
import {authenticateRequest} from '@/lib/auth';
import {dbExec, dbQuery} from '@/lib/db';
import {generateId, generateShortCode} from '@/lib/crypto';
import {buildSiteKnowledgeContext} from '@/lib/ai-knowledge';
import {generateBuiltInSiteReply} from '@/lib/local-assistant';

export async function POST(req: NextRequest) {
  try {
    const {message, history} = await req.json();
    if (!message || typeof message !== 'string') {
      return NextResponse.json({error: 'Message is required.'}, {status: 400});
    }

    const ctx = await authenticateRequest(req);

    let clientContextBlock =
      'Caller is an unauthenticated public visitor. Only discuss public ADGO Digital services, packages, and onboarding process. Never reveal private client data.';
    let subs: Array<Record<string, unknown>> = [];
    let invoices: Array<Record<string, unknown>> = [];
    let projects: Array<Record<string, unknown>> = [];
    let reports: Array<Record<string, unknown>> = [];

    if (ctx?.client) {
      [subs, invoices, projects, reports] = await Promise.all([
        dbQuery('SELECT package_name, monthly_price, currency, status, start_date, next_renewal_date FROM subscriptions WHERE client_id = ?', [
          ctx.client.id,
        ]),
        dbQuery('SELECT invoice_number, installment_label, total_amount, paid_amount, currency, due_date, status FROM invoices WHERE client_id = ?', [
          ctx.client.id,
        ]),
        dbQuery('SELECT name, status, progress_percent FROM projects WHERE client_id = ?', [
          ctx.client.id,
        ]),
        // Strictly exclude internal_notes
        dbQuery('SELECT report_type, report_date, title, summary FROM reports WHERE client_id = ? AND is_published = 1 ORDER BY report_date DESC LIMIT 5', [
          ctx.client.id,
        ]),
      ]);

      clientContextBlock = `Authenticated Client: ${ctx.client.full_name} (${ctx.client.business_name}).
Subscriptions: ${JSON.stringify(subs)}
Invoices: ${JSON.stringify(invoices)}
Projects: ${JSON.stringify(projects)}
Latest Published Reports: ${JSON.stringify(reports)}
Available Client Portal Tabs: Overview, My Package, Project Progress, Tasks, Reports, Payments & Invoices, Contracts, Documents, Credentials Vault, Approvals, Messages, Support Tickets.`;
    }

    const clientSnapshot = ctx?.client
      ? {
          fullName: ctx.client.full_name,
          businessName: ctx.client.business_name,
          subscriptions: subs,
          invoices,
          projects,
        }
      : null;

    if (!process.env.GEMINI_API_KEY) {
      const builtIn = await generateBuiltInSiteReply(message, clientSnapshot);
      return NextResponse.json({
        reply: builtIn.reply,
        ticketNumber: null,
      });
    }

    try {
      const ai = new GoogleGenAI({
        apiKey: process.env.GEMINI_API_KEY,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });
      const {knowledgePrompt} = await buildSiteKnowledgeContext();

      const createTicketTool = {
        name: 'create_support_ticket',
        description: 'Creates a support ticket for the authenticated client when an issue requires human follow-up or escalation.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            subject: {type: Type.STRING, description: 'Concise ticket subject'},
            description: {type: Type.STRING, description: 'Detailed description of the client issue'},
            category: {type: Type.STRING, description: 'billing, technical, seo, ads, or general'},
            priority: {type: Type.STRING, description: 'low, normal, high, or urgent'},
          },
          required: ['subject', 'description', 'category'],
        },
      };

      const systemInstruction = `You are the ADGO Digital Support Assistant.
${knowledgePrompt}

Authorization Context:
${clientContextBlock}

Rules:
- Be concise, helpful, and accurate. Match the visitor's language (English or Roman Urdu).
- Direct authenticated clients to the exact Client Portal tab (e.g., "Payments & Invoices", "Approvals", "Credentials Vault").
- Never fabricate metrics, invoices, or project statuses.
- Never share internal agency notes or another client's data.
- If the client asks to escalate or report a problem (and is authenticated as a client), invoke create_support_ticket.`;

      const contents = [
        ...(Array.isArray(history)
          ? history.slice(-6).map((h: {role: string; text: string}) => ({
              role: h.role === 'model' ? 'model' : 'user',
              parts: [{text: String(h.text)}],
            }))
          : []),
        {role: 'user', parts: [{text: message}]},
      ];

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents,
        config: {
          systemInstruction,
          tools: ctx?.client ? [{functionDeclarations: [createTicketTool]}] : undefined,
        },
      });

      let createdTicketNumber: string | null = null;
      if (response.functionCalls && response.functionCalls.length > 0 && ctx?.client) {
        const fc = response.functionCalls[0];
        if (fc.name === 'create_support_ticket') {
          const args = (fc.args || {}) as Record<string, string>;
          const ticketNumber = generateShortCode('TKT');
          const now = new Date().toISOString();
          await dbExec(
            `INSERT INTO support_tickets (id, ticket_number, client_id, subject, description, category, priority, status, source, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, 'open', 'ai_escalation', ?, ?)`,
            [
              generateId('tkt'),
              ticketNumber,
              ctx.client.id,
              args.subject || 'AI Escalated Support Request',
              args.description || message,
              args.category || 'general',
              ['low', 'normal', 'high', 'urgent'].includes(args.priority) ? args.priority : 'normal',
              now,
              now,
            ]
          );
          createdTicketNumber = ticketNumber;
        }
      }

      const replyText =
        response.text ||
        (createdTicketNumber
          ? `I have opened Support Ticket ${createdTicketNumber} for your team. A human specialist will review it shortly.`
          : 'How can I assist you with ADGO Digital services or your workspace today?');

      return NextResponse.json({
        reply: createdTicketNumber
          ? `${replyText}\n\nTicket Created: ${createdTicketNumber}`
          : replyText,
        ticketNumber: createdTicketNumber,
      });
    } catch (geminiErr) {
      console.warn('Gemini support fallback engaged:', geminiErr);
      const builtIn = await generateBuiltInSiteReply(message, clientSnapshot);
      return NextResponse.json({
        reply: builtIn.reply,
        ticketNumber: null,
      });
    }
  } catch (err) {
    console.error('AI Support error:', err);
    return NextResponse.json(
      {error: err instanceof Error ? err.message : 'AI support service unavailable.'},
      {status: 500}
    );
  }
}

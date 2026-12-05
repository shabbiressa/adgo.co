import {NextRequest, NextResponse} from 'next/server';
import {z} from 'zod';
import {dbExec, dbGet, dbInsertIgnore, dbQuery} from '@/lib/db';
import {generateId} from '@/lib/crypto';
import {ADMIN_ROLES, logAudit, requireAuth} from '@/lib/auth';

const leadSchema = z.object({
  type: z.enum(['lead', 'newsletter']).default('lead'),
  name: z.string().trim().min(2).max(120).optional(),
  email: z.string().trim().email().max(255),
  phone: z.string().trim().max(40).optional(),
  whatsapp: z.string().trim().max(40).optional(),
  company: z.string().trim().max(120).optional(),
  serviceInterest: z.string().trim().max(160).optional(),
  budget: z.string().trim().max(100).optional(),
  source: z.string().trim().max(48).optional(),
  message: z.string().trim().max(3000).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = leadSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({error: 'Please enter a valid email and required details.'}, {status: 400});
    }

    const now = new Date().toISOString();
    const email = parsed.data.email.toLowerCase();

    if (parsed.data.type === 'newsletter') {
      await dbInsertIgnore(
        'newsletter_subscribers (id, email, subscribed_at) VALUES (?, ?, ?)',
        [generateId('sub'), email, now]
      );
      return NextResponse.json({ok: true, message: 'Subscribed to ADGO Digital updates.'});
    }

    if (!parsed.data.name) {
      return NextResponse.json({error: 'Name is required for inquiries.'}, {status: 400});
    }

    const leadId = generateId('led');
    await dbExec(
      `INSERT INTO leads (id, name, email, phone, whatsapp, company, service_interest, budget, source, message, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'new', ?)`,
      [
        leadId,
        parsed.data.name,
        email,
        parsed.data.phone || '',
        parsed.data.whatsapp || parsed.data.phone || '',
        parsed.data.company || '',
        parsed.data.serviceInterest || 'General Consultation',
        parsed.data.budget || 'Not specified',
        parsed.data.source || 'contact_form',
        parsed.data.message || '',
        now,
      ]
    );

    const admins = await dbQuery<{id: string}>(
      "SELECT id FROM users WHERE role IN ('super_admin', 'admin')"
    );
    for (const adm of admins) {
      await dbInsertIgnore(
        `notifications (id, user_id, type, title, body, link_url, is_read, idempotency_key, created_at)
         VALUES (?, ?, 'announcement', ?, ?, '/admin?tab=leads', 0, ?, ?)`,
        [
          generateId('ntf'),
          adm.id,
          `New Lead: ${parsed.data.name}`,
          `${parsed.data.serviceInterest || 'Inquiry'} from ${parsed.data.company || email}`,
          `lead_ntf_${adm.id}_${leadId}`,
          now,
        ]
      );
    }

    return NextResponse.json({
      ok: true,
      leadId,
      message: 'Inquiry submitted. Our strategy team will respond shortly.',
    });
  } catch (err) {
    console.error('Lead API error:', err);
    return NextResponse.json({error: 'Failed to submit inquiry.'}, {status: 500});
  }
}

export async function GET(req: NextRequest) {
  const authResult = await requireAuth(req, ADMIN_ROLES);
  if (authResult.error) return authResult.error;
  const leads = await dbQuery('SELECT * FROM leads ORDER BY created_at DESC LIMIT 200');
  return NextResponse.json({leads});
}

export async function PATCH(req: NextRequest) {
  const authResult = await requireAuth(req, ADMIN_ROLES);
  if (authResult.error) return authResult.error;

  const {id, status, assignedTo, followUpDate, notes} = await req.json();
  if (!id) {
    return NextResponse.json({error: 'Lead ID required.'}, {status: 400});
  }
  const existing = await dbGet<{id: string}>('SELECT id FROM leads WHERE id = ?', [id]);
  if (!existing) {
    return NextResponse.json({error: 'Lead not found.'}, {status: 404});
  }

  await dbExec(
    'UPDATE leads SET status = COALESCE(?, status), assigned_to = ?, follow_up_date = ?, notes = ? WHERE id = ?',
    [status || null, assignedTo || null, followUpDate || null, notes || null, id]
  );

  await logAudit({
    actorId: authResult.ctx.user.id,
    actorEmail: authResult.ctx.user.email,
    action: 'lead.updated',
    targetType: 'lead',
    targetId: id,
    details: {status},
  });

  return NextResponse.json({ok: true});
}

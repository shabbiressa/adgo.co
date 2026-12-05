import {NextRequest, NextResponse} from 'next/server';
import {z} from 'zod';
import {ADMIN_ROLES, requireAuth} from '@/lib/auth';
import {dbExec, dbGet, dbInsertIgnore} from '@/lib/db';
import {generateId} from '@/lib/crypto';

const reportSchema = z.object({
  clientId: z.string().min(2),
  projectId: z.string().optional(),
  reportType: z.enum(['daily', 'weekly', 'monthly']),
  reportDate: z.string().min(8),
  serviceCategory: z.string().min(2),
  title: z.string().trim().min(3).max(200),
  summary: z.string().trim().min(5).max(4000),
  workCompleted: z.string().trim().min(3).max(4000),
  clientNotes: z.string().max(2000).optional(),
  internalNotes: z.string().max(2000).optional(),
  metrics: z.record(z.string(), z.union([z.string(), z.number()])).optional(),
  isPublished: z.boolean().default(true),
});

export async function POST(req: NextRequest) {
  const authResult = await requireAuth(req, ADMIN_ROLES);
  if (authResult.error) return authResult.error;

  const raw = await req.json();
  const parsed = reportSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({error: 'Valid report fields are required.'}, {status: 400});
  }

  const id = generateId('rep');
  const now = new Date().toISOString();

  await dbExec(
    `INSERT INTO reports (
      id, client_id, project_id, report_type, report_date, service_category,
      title, summary, metrics_json, work_completed, client_notes, internal_notes,
      is_published, author_id, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      parsed.data.clientId,
      parsed.data.projectId || '',
      parsed.data.reportType,
      parsed.data.reportDate,
      parsed.data.serviceCategory,
      parsed.data.title,
      parsed.data.summary,
      JSON.stringify(parsed.data.metrics || {}),
      parsed.data.workCompleted,
      parsed.data.clientNotes || '',
      parsed.data.internalNotes || '',
      parsed.data.isPublished ? 1 : 0,
      authResult.ctx.user.id,
      now,
    ]
  );

  if (parsed.data.isPublished) {
    const cli = await dbGet<{user_id: string}>('SELECT user_id FROM clients WHERE id = ?', [
      parsed.data.clientId,
    ]);
    if (cli) {
      await dbInsertIgnore(
        `notifications (id, user_id, client_id, type, title, body, link_url, is_read, idempotency_key, created_at)
         VALUES (?, ?, ?, 'new_report', ?, ?, '/client/dashboard?tab=reports', 0, ?, ?)`,
        [
          generateId('ntf'),
          cli.user_id,
          parsed.data.clientId,
          `New ${parsed.data.reportType} report published`,
          `${parsed.data.title} (${parsed.data.reportDate})`,
          `rep_pub_${id}`,
          now,
        ]
      );
    }
  }

  return NextResponse.json({ok: true, id});
}

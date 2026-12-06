import {NextRequest, NextResponse} from 'next/server';
import {requireAuth} from '@/lib/auth';
import {dbGet, dbQuery} from '@/lib/db';
import {getSiteConfig, runPaymentReminderSweep} from '@/lib/workflows';

export async function GET(req: NextRequest) {
  const authResult = await requireAuth(req);
  if (authResult.error) return authResult.error;

  const {user, client} = authResult.ctx;
  if (!client) {
    return NextResponse.json({
      onboarded: false,
      user,
      client: null,
    });
  }

  await runPaymentReminderSweep(client.id);

  const [
    fullClient,
    subscriptions,
    projects,
    projectServices,
    tasks,
    invoices,
    payments,
    contracts,
    reports,
    documents,
    approvals,
    notifications,
    tickets,
    conversation,
    siteConfig,
  ] = await Promise.all([
    dbGet('SELECT * FROM clients WHERE id = ?', [client.id]),
    dbQuery('SELECT * FROM subscriptions WHERE client_id = ? ORDER BY created_at DESC', [client.id]),
    dbQuery('SELECT * FROM projects WHERE client_id = ? ORDER BY created_at DESC', [client.id]),
    dbQuery('SELECT * FROM project_services WHERE client_id = ? ORDER BY service_name ASC', [client.id]),
    dbQuery('SELECT * FROM tasks WHERE client_id = ? ORDER BY created_at DESC LIMIT 100', [client.id]),
    dbQuery('SELECT * FROM invoices WHERE client_id = ? ORDER BY due_date ASC', [client.id]),
    dbQuery('SELECT * FROM payments WHERE client_id = ? ORDER BY submitted_at DESC', [client.id]),
    dbQuery(
      `SELECT ct.*, sub.special_requirements, sub.next_renewal_date, sub.duration_months
       FROM contracts ct
       LEFT JOIN subscriptions sub ON sub.id = ct.subscription_id
       WHERE ct.client_id = ?
       ORDER BY ct.created_at DESC`,
      [client.id]
    ),
    // Explicitly omit internal_notes so clients never receive internal agency notes
    dbQuery(
      `SELECT id, client_id, project_id, report_type, report_date, service_category, title, summary, metrics_json, work_completed, client_notes, is_published, created_at
       FROM reports WHERE client_id = ? AND is_published = 1 ORDER BY report_date DESC LIMIT 100`,
      [client.id]
    ),
    dbQuery('SELECT * FROM documents WHERE client_id = ? ORDER BY created_at DESC', [client.id]),
    dbQuery('SELECT * FROM approvals WHERE client_id = ? ORDER BY created_at DESC', [client.id]),
    dbQuery('SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 50', [user.id]),
    dbQuery('SELECT * FROM support_tickets WHERE client_id = ? ORDER BY created_at DESC', [client.id]),
    dbGet<{id: string; subject: string; last_message_at: string}>(
      'SELECT * FROM conversations WHERE client_id = ?',
      [client.id]
    ),
    getSiteConfig(),
  ]);

  const messages = conversation
    ? await dbQuery('SELECT * FROM messages WHERE conversation_id = ? ORDER BY created_at ASC LIMIT 200', [
        conversation.id,
      ])
    : [];

  let assignedManager: {full_name: string; email: string; role: string} | null = null;
  if (client.assigned_pm_id) {
    assignedManager = await dbGet<{full_name: string; email: string; role: string}>(
      'SELECT full_name, email, role FROM users WHERE id = ?',
      [client.assigned_pm_id]
    );
  }

  return NextResponse.json({
    onboarded: true,
    user,
    client: fullClient,
    assignedManager,
    subscriptions,
    projects,
    projectServices,
    tasks,
    invoices,
    payments,
    contracts,
    reports,
    documents,
    approvals,
    notifications,
    tickets,
    conversation,
    messages,
    paymentMethods: siteConfig.paymentMethods || {},
    whatsappNumber: siteConfig.whatsappNumber || '923336660781',
    liveAgentOnline: Boolean((siteConfig.integrations as Record<string, unknown> | undefined)?.liveAgentOnline ?? true),
  });
}

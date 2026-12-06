import {NextRequest, NextResponse} from 'next/server';
import {ADMIN_ROLES, requireAuth} from '@/lib/auth';
import {dbQuery, getDatabaseEngine} from '@/lib/db';
import {getSiteConfig, runPaymentReminderSweep} from '@/lib/workflows';

export async function GET(req: NextRequest) {
  const authResult = await requireAuth(req, ADMIN_ROLES);
  if (authResult.error) return authResult.error;

  await runPaymentReminderSweep();

  const [
    clients,
    packages,
    subscriptions,
    contracts,
    invoices,
    payments,
    projects,
    projectServices,
    tasks,
    reports,
    leads,
    team,
    tickets,
    conversations,
    services,
    blogs,
    portfolio,
    teamPage,
    faqs,
    testimonials,
    seo,
    redirects,
    media,
    auditLogs,
    liveChatSessions,
    siteConfig,
  ] = await Promise.all([
    dbQuery(
      `SELECT c.*, u.status as user_status, u.email_verified
       FROM clients c LEFT JOIN users u ON u.id = c.user_id ORDER BY c.created_at DESC`
    ),
    dbQuery('SELECT * FROM packages ORDER BY sort_order ASC'),
    dbQuery('SELECT * FROM subscriptions ORDER BY created_at DESC'),
    dbQuery(
      `SELECT ct.*, cl.business_name, cl.full_name as client_name,
              cl.email as client_email, cl.whatsapp as client_whatsapp,
              cl.address as client_address, cl.city as client_city, cl.country as client_country,
              sub.special_requirements
       FROM contracts ct
       LEFT JOIN clients cl ON cl.id = ct.client_id
       LEFT JOIN subscriptions sub ON sub.id = ct.subscription_id
       ORDER BY ct.created_at DESC`
    ),
    dbQuery(
      `SELECT inv.*, cl.business_name, cl.full_name as client_name, cl.email as client_email,
              cl.whatsapp as client_whatsapp, cl.address as client_address,
              cl.city as client_city, cl.country as client_country
       FROM invoices inv LEFT JOIN clients cl ON cl.id = inv.client_id ORDER BY inv.due_date ASC`
    ),
    dbQuery(
      `SELECT p.*, cl.business_name, cl.full_name as client_name, inv.invoice_number
       FROM payments p
       LEFT JOIN clients cl ON cl.id = p.client_id
       LEFT JOIN invoices inv ON inv.id = p.invoice_id
       ORDER BY p.submitted_at DESC`
    ),
    dbQuery(
      `SELECT pr.*, cl.business_name
       FROM projects pr LEFT JOIN clients cl ON cl.id = pr.client_id ORDER BY pr.created_at DESC`
    ),
    dbQuery('SELECT * FROM project_services ORDER BY service_name ASC'),
    dbQuery(
      `SELECT t.*, cl.business_name
       FROM tasks t LEFT JOIN clients cl ON cl.id = t.client_id ORDER BY t.created_at DESC LIMIT 200`
    ),
    dbQuery(
      `SELECT r.*, cl.business_name
       FROM reports r LEFT JOIN clients cl ON cl.id = r.client_id ORDER BY r.created_at DESC LIMIT 150`
    ),
    dbQuery('SELECT * FROM leads ORDER BY created_at DESC LIMIT 200'),
    dbQuery(
      "SELECT id, email, full_name, role, status, email_verified, created_at FROM users WHERE role != 'client' ORDER BY created_at ASC"
    ),
    dbQuery(
      `SELECT t.*, cl.business_name
       FROM support_tickets t LEFT JOIN clients cl ON cl.id = t.client_id ORDER BY t.created_at DESC LIMIT 150`
    ),
    dbQuery(
      `SELECT cv.*, cl.business_name, cl.full_name
       FROM conversations cv LEFT JOIN clients cl ON cl.id = cv.client_id ORDER BY cv.last_message_at DESC`
    ),
    dbQuery('SELECT * FROM service_pages ORDER BY sort_order ASC'),
    dbQuery('SELECT * FROM blog_posts ORDER BY published_at DESC'),
    dbQuery('SELECT * FROM portfolio_projects ORDER BY sort_order ASC'),
    dbQuery('SELECT * FROM team_members ORDER BY sort_order ASC'),
    dbQuery('SELECT * FROM faqs ORDER BY sort_order ASC'),
    dbQuery('SELECT * FROM testimonials ORDER BY created_at DESC'),
    dbQuery('SELECT * FROM seo_metadata ORDER BY route_path ASC'),
    dbQuery('SELECT * FROM redirects ORDER BY created_at DESC'),
    dbQuery('SELECT * FROM media_library ORDER BY created_at DESC'),
    dbQuery('SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 100'),
    dbQuery(
      `SELECT id, visitor_name, visitor_email, visitor_whatsapp, page_url, status,
              assigned_agent_id, assigned_agent_name, escalation_reason, email_alert_sent,
              email_alert_status, unread_by_admin, last_message_at, created_at
       FROM live_chat_sessions ORDER BY last_message_at DESC LIMIT 100`
    ),
    getSiteConfig(),
  ]);

  return NextResponse.json({
    databaseEngine: getDatabaseEngine(),
    user: authResult.ctx.user,
    clients,
    packages,
    subscriptions,
    contracts,
    invoices,
    payments,
    projects,
    projectServices,
    tasks,
    reports,
    leads,
    team,
    tickets,
    conversations,
    services,
    blogs,
    portfolio,
    teamPage,
    faqs,
    testimonials,
    seo,
    redirects,
    media,
    auditLogs,
    liveChatSessions,
    siteConfig,
  });
}

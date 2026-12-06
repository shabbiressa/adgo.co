import {dbExec, dbGet, dbQuery, dbTransaction, isMySqlMode} from './db';
import {generateId, generateShortCode} from './crypto';

const DEFAULT_PROJECT_SERVICES = [
  'Website Development',
  'Website SEO',
  'Google Business Profile SEO',
  'Backlink Building',
  'Social Media Marketing',
  'Facebook Ads',
  'Instagram Ads',
  'Content Creation',
  'Graphic Design',
];

function addDaysIso(startDateStr: string, days: number): string {
  const dt = new Date(startDateStr);
  if (Number.isNaN(dt.getTime())) {
    const fallback = new Date();
    fallback.setUTCDate(fallback.getUTCDate() + days);
    return fallback.toISOString().slice(0, 10);
  }
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}

function addMonthsIso(startDateStr: string, months: number): string {
  const dt = new Date(startDateStr);
  if (Number.isNaN(dt.getTime())) {
    const fallback = new Date();
    fallback.setUTCMonth(fallback.getUTCMonth() + months);
    return fallback.toISOString().slice(0, 10);
  }
  dt.setUTCMonth(dt.getUTCMonth() + months);
  return dt.toISOString().slice(0, 10);
}

export async function getSiteConfig(): Promise<Record<string, unknown>> {
  const row = await dbGet<{setting_value: string}>(
    'SELECT setting_value FROM cms_settings WHERE setting_key = ?',
    ['site_config']
  );
  if (!row) return {};
  try {
    return JSON.parse(row.setting_value);
  } catch {
    return {};
  }
}

export interface OnboardingInput {
  userId: string;
  userEmail: string;
  fullName: string;
  whatsapp: string;
  altPhone?: string;
  country: string;
  city: string;
  address: string;
  businessName: string;
  businessCategory: string;
  businessWebsite?: string;
  businessAddress?: string;
  businessEmail?: string;
  businessPhone?: string;
  businessDescription?: string;
  targetAudience?: string;
  targetLocation?: string;
  businessLogoUrl?: string;
  socialLinks?: Record<string, string>;
  packageId: string;
  startDate: string;
  specialRequirements?: string;
  signerName: string;
  signatureDataUrl: string;
  signerIp: string;
}

export async function runOnboardingWorkflow(input: OnboardingInput) {
  const pkg = await dbGet<{
    id: string;
    name: string;
    monthly_price: number;
    currency: string;
    billing_frequency: string;
    deposit_percent: number;
    second_payment_days: number;
    duration_months: number;
    services_json: string;
    deliverables_json: string;
    terms_summary: string;
  }>('SELECT * FROM packages WHERE id = ? OR slug = ?', [input.packageId, input.packageId]);

  if (!pkg) {
    throw new Error('Selected package was not found.');
  }

  const siteConfig = await getSiteConfig();
  const rules = (siteConfig.automationRules || {}) as Record<string, unknown>;
  const contractTpl = (siteConfig.contractTemplate || {}) as Record<string, string>;

  const now = new Date().toISOString();
  const startDate = input.startDate || now.slice(0, 10);
  const renewalDate = addMonthsIso(startDate, 1);
  const secondDueDate = addDaysIso(startDate, Number(pkg.second_payment_days || 14));

  const total = Number(pkg.monthly_price);
  const depositPct = Math.min(100, Math.max(10, Number(pkg.deposit_percent || 50)));
  const firstAmount = Math.round((total * depositPct) / 100);
  const secondAmount = Math.max(0, total - firstAmount);

  const deliverables: string[] = JSON.parse(pkg.deliverables_json || '[]');
  const services: string[] = JSON.parse(pkg.services_json || '[]');

  return dbTransaction(async (tx) => {
    const existingClient = await tx.get<{id: string}>(
      'SELECT id FROM clients WHERE user_id = ?',
      [input.userId]
    );

    const clientId = existingClient?.id || generateId('cli');
    if (!existingClient) {
      await tx.exec(
        `INSERT INTO clients (
          id, user_id, full_name, email, whatsapp, alt_phone, country, city, address,
          business_name, business_category, business_website, business_address, business_email,
          business_phone, business_description, target_audience, target_location, business_logo_url,
          social_links_json, assigned_pm_id, status, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?)`,
        [
          clientId,
          input.userId,
          input.fullName,
          input.userEmail,
          input.whatsapp,
          input.altPhone || '',
          input.country,
          input.city,
          input.address,
          input.businessName,
          input.businessCategory,
          input.businessWebsite || '',
          input.businessAddress || input.address,
          input.businessEmail || input.userEmail,
          input.businessPhone || input.whatsapp,
          input.businessDescription || '',
          input.targetAudience || '',
          input.targetLocation || `${input.city}, ${input.country}`,
          input.businessLogoUrl || '',
          JSON.stringify(input.socialLinks || {}),
          null,
          now,
        ]
      );
    } else {
      await tx.exec(
        `UPDATE clients SET
          full_name = ?, whatsapp = ?, alt_phone = ?, country = ?, city = ?, address = ?,
          business_name = ?, business_category = ?, business_website = ?, business_address = ?,
          business_email = ?, business_phone = ?, business_description = ?, target_audience = ?,
          target_location = ?, business_logo_url = ?, social_links_json = ?
         WHERE id = ?`,
        [
          input.fullName,
          input.whatsapp,
          input.altPhone || '',
          input.country,
          input.city,
          input.address,
          input.businessName,
          input.businessCategory,
          input.businessWebsite || '',
          input.businessAddress || input.address,
          input.businessEmail || input.userEmail,
          input.businessPhone || input.whatsapp,
          input.businessDescription || '',
          input.targetAudience || '',
          input.targetLocation || `${input.city}, ${input.country}`,
          input.businessLogoUrl || '',
          JSON.stringify(input.socialLinks || {}),
          clientId,
        ]
      );
    }

    const subscriptionId = generateId('sub');
    await tx.exec(
      `INSERT INTO subscriptions (
        id, client_id, package_id, package_name, monthly_price, currency,
        deposit_percent, second_payment_days, start_date, next_renewal_date,
        duration_months, special_requirements, status, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending_payment', ?)`,
      [
        subscriptionId,
        clientId,
        pkg.id,
        pkg.name,
        total,
        pkg.currency,
        depositPct,
        Number(pkg.second_payment_days || 14),
        startDate,
        renewalDate,
        pkg.duration_months,
        input.specialRequirements || '',
        now,
      ]
    );

    const contractId = generateId('ctr');
    const contractNumber = generateShortCode('ADGO-CTR');
    const paymentTermsText = `${depositPct}% advance (${pkg.currency} ${firstAmount.toLocaleString()}) due upon onboarding; remaining ${100 - depositPct}% (${pkg.currency} ${secondAmount.toLocaleString()}) due after ${pkg.second_payment_days} days (${secondDueDate}). ${pkg.billing_frequency === 'monthly' ? `Monthly renewal (${pkg.currency} ${total.toLocaleString()}) starts on ${renewalDate}.` : ''}`;

    const fullAddress = [input.businessAddress || input.address, input.city, input.country]
      .filter(Boolean)
      .join(', ');
    const clientEmailFinal = input.businessEmail || input.userEmail;
    const clientWhatsappFinal = input.whatsapp || input.businessPhone || '';
    const clientAdditions = (input.specialRequirements || '').trim();

    const bodyText = [
      `SERVICE AGREEMENT (${contractNumber})`,
      `Effective Date: ${startDate} | Renewal Date: ${renewalDate}`,
      `Agency: ${contractTpl.companyLegalName || 'ADGO Digital (Pvt.) Ltd.'} — ${contractTpl.companyAddress || 'Trade Center, Gulberg Greens, Islamabad'}`,
      [
        `Client Name: ${input.fullName}`,
        `Package Name: ${pkg.name} (${pkg.currency} ${total.toLocaleString()} / ${pkg.billing_frequency})`,
        `Business Name: ${input.businessName} (${input.businessCategory})`,
        `Address: ${fullAddress}`,
        `WhatsApp: ${clientWhatsappFinal}`,
        `Email: ${clientEmailFinal}`,
      ].join('\n'),
      `Package Details & Investment Terms:\n${paymentTermsText}\nContract Duration: ${pkg.duration_months || 3} Month(s)\nComplete Package Deliverables:\n${deliverables.map((d, idx) => `${idx + 1}. ${d}`).join('\n')}`,
      clientAdditions
        ? `Client Addition / Special Requirements:\n${clientAdditions}`
        : `Client Addition / Special Requirements:\nStandard package deliverables apply (no additional custom requirements requested).`,
      [
        `Terms & Conditions:`,
        `1. Responsibilities: ADGO Digital delivers the contracted deliverables on milestone schedules and publishes transparent execution reports inside the Client Portal; the Client provides timely brand assets, account access, and feedback approvals.`,
        `2. Revision Policy: ${contractTpl.revisionPolicy || 'Up to two revision rounds per deliverable batch.'}`,
        `3. Cancellation Policy: ${contractTpl.cancellationPolicy || '14 days written notice before renewal date.'}`,
        `4. Confidentiality: ${contractTpl.confidentialityClause || 'All client data and credentials remain strictly confidential.'}`,
      ].join('\n'),
      `Authorized Execution:\nCompany Authorized Signatory: ${contractTpl.companyLegalName || 'ADGO Digital (Pvt.) Ltd.'}\nClient Authorized Signatory: ${input.signerName} (${now} · IP ${input.signerIp})`,
    ].join('\n\n');

    if (rules.autoGenerateContract !== false) {
      await tx.exec(
        `INSERT INTO contracts (
          id, contract_number, version, client_id, subscription_id, package_name,
          monthly_price, currency, payment_terms, deliverables_json, start_date,
          body_text, signer_name, signature_data_url, accepted_terms, signed_at, signer_ip, status, created_at
        ) VALUES (?, ?, 1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, 'signed', ?)`,
        [
          contractId,
          contractNumber,
          clientId,
          subscriptionId,
          pkg.name,
          total,
          pkg.currency,
          paymentTermsText,
          JSON.stringify(deliverables),
          startDate,
          bodyText,
          input.signerName,
          input.signatureDataUrl,
          now,
          input.signerIp,
          now,
        ]
      );

      await tx.exec(
        `INSERT INTO documents (id, client_id, title, doc_type, reference_id, file_url, file_name, uploaded_by, created_at)
         VALUES (?, ?, ?, 'contract', ?, ?, ?, ?, ?)`,
        [
          generateId('doc'),
          clientId,
          `Signed Service Agreement — ${pkg.name}`,
          contractId,
          `/api/contracts/${contractId}`,
          `${contractNumber}.pdf`,
          input.userId,
          now,
        ]
      );
    }

    let firstInvoiceId: string | null = null;
    if (rules.autoGenerateInitialInvoices !== false) {
      firstInvoiceId = generateId('inv');
      const inv1Num = generateShortCode('INV');
      await tx.exec(
        `INSERT INTO invoices (
          id, invoice_number, client_id, subscription_id, package_name, billing_period,
          installment_label, total_amount, paid_amount, currency, due_date, status, notes, idempotency_key, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, 'due_today', ?, ?, ?)`,
        [
          firstInvoiceId,
          inv1Num,
          clientId,
          subscriptionId,
          pkg.name,
          `${startDate} to ${renewalDate}`,
          `Installment 1 (${depositPct}% Advance)`,
          firstAmount,
          pkg.currency,
          startDate,
          'Advance milestone payment required to start execution.',
          `onboard_inv1_${subscriptionId}`,
          now,
        ]
      );

      if (secondAmount > 0) {
        const secondInvoiceId = generateId('inv');
        const inv2Num = generateShortCode('INV');
        await tx.exec(
          `INSERT INTO invoices (
            id, invoice_number, client_id, subscription_id, package_name, billing_period,
            installment_label, total_amount, paid_amount, currency, due_date, status, notes, idempotency_key, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, 'upcoming', ?, ?, ?)`,
          [
            secondInvoiceId,
            inv2Num,
            clientId,
            subscriptionId,
            pkg.name,
            `${startDate} to ${renewalDate}`,
            `Installment 2 (${100 - depositPct}% Balance — Day ${pkg.second_payment_days})`,
            secondAmount,
            pkg.currency,
            secondDueDate,
            `Remaining ${100 - depositPct}% balance due after ${pkg.second_payment_days} days.`,
            `onboard_inv2_${subscriptionId}`,
            now,
          ]
        );
      }
    }

    const projectId = generateId('prj');
    if (rules.autoCreateProject !== false) {
      await tx.exec(
        `INSERT INTO projects (id, client_id, subscription_id, name, status, progress_percent, start_date, target_date, manager_id, notes, created_at)
         VALUES (?, ?, ?, ?, 'in_progress', 5, ?, ?, ?, ?, ?)`,
        [
          projectId,
          clientId,
          subscriptionId,
          `${input.businessName} — ${pkg.name}`,
          startDate,
          renewalDate,
          null,
          input.specialRequirements || 'Initial onboarding project generated automatically.',
          now,
        ]
      );

      for (const svcName of DEFAULT_PROJECT_SERVICES) {
        const included = services.some((s) =>
          s.toLowerCase().includes(svcName.split(' ')[0].toLowerCase())
        );
        await tx.exec(
          `INSERT INTO project_services (id, project_id, client_id, service_name, status, progress_percent, assigned_to, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            generateId('psv'),
            projectId,
            clientId,
            svcName,
            included ? 'in_progress' : 'not_started',
            included ? 10 : 0,
            null,
            now,
          ]
        );
      }

      const defaultTasks = [
        {cat: 'Onboarding', title: 'Review business brief & brand assets', priority: 'high'},
        {cat: 'Credentials', title: 'Verify domain, analytics & social access in Vault', priority: 'high'},
        {cat: 'Strategy', title: `Publish ${pkg.name} 30-day execution roadmap`, priority: 'medium'},
      ];
      for (const t of defaultTasks) {
        await tx.exec(
          `INSERT INTO tasks (id, project_id, client_id, service_category, title, description, priority, status, due_date, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, 'todo', ?, ?)`,
          [
            generateId('tsk'),
            projectId,
            clientId,
            t.cat,
            t.title,
            `Auto-created onboarding milestone for ${input.businessName}.`,
            t.priority,
            addDaysIso(startDate, 3),
            now,
          ]
        );
      }
    }

    const convExisting = await tx.get<{id: string}>(
      'SELECT id FROM conversations WHERE client_id = ?',
      [clientId]
    );
    if (!convExisting) {
      const convId = generateId('cnv');
      await tx.exec(
        'INSERT INTO conversations (id, client_id, subject, last_message_at) VALUES (?, ?, ?, ?)',
        [convId, clientId, `${input.businessName} — Direct Agency Channel`, now]
      );
      await tx.exec(
        `INSERT INTO messages (id, conversation_id, sender_id, sender_role, sender_name, body, read_by_client, read_by_admin, created_at)
         VALUES (?, ?, 'system', 'admin', 'ADGO Onboarding Desk', ?, 0, 1, ?)`,
        [
          generateId('msg'),
          convId,
          `Welcome to ADGO Digital, ${input.fullName}. Your ${pkg.name} workspace, Service Agreement (${contractNumber}), and initial payment schedule are live. Upload your advance payment receipt in Payments to begin sprint execution.`,
          now,
        ]
      );
    }

    const insertIgnore = isMySqlMode() ? 'INSERT IGNORE INTO' : 'INSERT OR IGNORE INTO';
    await tx.exec(
      `${insertIgnore} notifications (id, user_id, client_id, type, title, body, link_url, is_read, idempotency_key, created_at)
       VALUES (?, ?, ?, 'new_invoice', ?, ?, '/client/dashboard?tab=payments', 0, ?, ?)`,
      [
        generateId('ntf'),
        input.userId,
        clientId,
        `Advance payment due: ${pkg.currency} ${firstAmount.toLocaleString()}`,
        `Your signed contract (${contractNumber}) is ready and your first installment is due on ${startDate}.`,
        `notif_client_onboard_${subscriptionId}`,
        now,
      ]
    );

    const admins = await tx.query<{id: string}>(
      "SELECT id FROM users WHERE role IN ('super_admin', 'admin')"
    );
    for (const adm of admins) {
      await tx.exec(
        `${insertIgnore} notifications (id, user_id, client_id, type, title, body, link_url, is_read, idempotency_key, created_at)
         VALUES (?, ?, ?, 'announcement', ?, ?, '/admin?tab=clients', 0, ?, ?)`,
        [
          generateId('ntf'),
          adm.id,
          clientId,
          `New Client Onboarded: ${input.businessName}`,
          `${input.fullName} selected ${pkg.name} (${pkg.currency} ${total.toLocaleString()}/mo) and signed ${contractNumber}.`,
          `notif_adm_${adm.id}_${subscriptionId}`,
          now,
        ]
      );
    }

    return {
      clientId,
      subscriptionId,
      contractId,
      contractNumber,
      firstInvoiceId,
      projectId,
    };
  });
}

export async function runPaymentReminderSweep(clientId?: string): Promise<void> {
  const siteConfig = await getSiteConfig();
  const rules = (siteConfig.automationRules || {}) as Record<string, unknown>;
  if (rules.autoPaymentReminders === false) return;

  const leadDays = Number(rules.reminderLeadDays || 3);
  const todayStr = new Date().toISOString().slice(0, 10);
  const soonDate = addDaysIso(todayStr, leadDays);

  const whereClause = clientId
    ? "WHERE status != 'paid' AND status != 'pending_verification' AND client_id = ?"
    : "WHERE status != 'paid' AND status != 'pending_verification'";

  const invoices = await dbQuery<{
    id: string;
    invoice_number: string;
    client_id: string;
    total_amount: number;
    paid_amount: number;
    currency: string;
    due_date: string;
    status: string;
  }>(`SELECT * FROM invoices ${whereClause}`, clientId ? [clientId] : []);

  const now = new Date().toISOString();
  const insertIgnore = isMySqlMode() ? 'INSERT IGNORE INTO' : 'INSERT OR IGNORE INTO';

  for (const inv of invoices) {
    const remaining = Math.max(0, Number(inv.total_amount) - Number(inv.paid_amount));
    if (remaining <= 0) continue;

    let nextStatus = inv.status;
    if (inv.due_date < todayStr) {
      nextStatus = 'overdue';
    } else if (inv.due_date === todayStr) {
      nextStatus = 'due_today';
    } else if (inv.due_date <= soonDate) {
      nextStatus = 'due_soon';
    } else {
      nextStatus = 'upcoming';
    }

    if (nextStatus !== inv.status) {
      await dbExec('UPDATE invoices SET status = ? WHERE id = ?', [nextStatus, inv.id]);
    }

    if (nextStatus === 'due_soon' || nextStatus === 'due_today' || nextStatus === 'overdue') {
      const cli = await dbGet<{user_id: string; business_name: string}>(
        'SELECT user_id, business_name FROM clients WHERE id = ?',
        [inv.client_id]
      );
      if (cli) {
        await dbExec(
          `${insertIgnore} notifications (id, user_id, client_id, type, title, body, link_url, is_read, idempotency_key, created_at)
           VALUES (?, ?, ?, 'payment_reminder', ?, ?, '/client/dashboard?tab=payments', 0, ?, ?)`,
          [
            generateId('ntf'),
            cli.user_id,
            inv.client_id,
            `Payment ${nextStatus === 'overdue' ? 'Overdue' : 'Reminder'}: ${inv.currency} ${remaining.toLocaleString()}`,
            `Your payment of ${inv.currency} ${remaining.toLocaleString()} (${inv.invoice_number}) is due on ${inv.due_date}.`,
            `pay_rem_${inv.id}_${nextStatus}_${todayStr}`,
            now,
          ]
        );
      }
    }
  }
}

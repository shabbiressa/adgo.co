import nodemailer from 'nodemailer';
import {getSiteConfig} from './workflows';

function escapeHtml(text: string): string {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function isEmailTransportConfigured(): boolean {
  return Boolean(
    process.env.SMTP_URL ||
      (process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD)
  );
}

export async function resolveNotifyRecipients(): Promise<string[]> {
  const siteConfig = await getSiteConfig();
  const integrations = (siteConfig.integrations || {}) as Record<string, unknown>;
  const raw =
    String(integrations.liveAgentNotifyEmail || '').trim() ||
    process.env.ADMIN_NOTIFY_EMAIL ||
    process.env.GMAIL_USER ||
    String(siteConfig.email || 'support@adgodigital.co');

  return raw
    .split(',')
    .map((e) => e.trim())
    .filter((e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e));
}

function createTransport() {
  if (process.env.SMTP_URL) {
    return nodemailer.createTransport(process.env.SMTP_URL);
  }
  if (process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD) {
    return nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.GMAIL_USER,
        pass: process.env.GMAIL_APP_PASSWORD,
      },
    });
  }
  return null;
}

export async function sendLiveAgentAlertEmail(params: {
  sessionId: string;
  visitorName: string;
  visitorEmail: string;
  visitorWhatsapp: string;
  pageUrl: string;
  reason: string;
  recentTranscript: Array<{sender_type: string; sender_name: string; body: string; created_at: string}>;
  appOrigin?: string;
}): Promise<{sent: boolean; recipient: string; status: string; adminJoinUrl: string}> {
  const recipients = await resolveNotifyRecipients();
  const recipientStr = recipients.join(', ') || 'support@adgodigital.co';
  const baseUrl = (process.env.APP_URL || params.appOrigin || 'https://www.adgodigital.co').replace(/\/$/, '');
  const adminJoinUrl = `${baseUrl}/admin?tab=live-chat&session=${encodeURIComponent(params.sessionId)}`;

  const transporter = createTransport();
  if (!transporter || recipients.length === 0) {
    return {
      sent: false,
      recipient: recipientStr,
      status: 'awaiting_smtp_config',
      adminJoinUrl,
    };
  }

  const transcriptLines = params.recentTranscript
    .slice(-8)
    .map((m) => `[${m.sender_name}] ${m.body}`)
    .join('\n');

  const transcriptHtml = params.recentTranscript
    .slice(-8)
    .map(
      (m) =>
        `<div style="margin-bottom:8px;padding:8px 10px;border-radius:6px;background:#f8fafc;border:1px solid #e2e8f0;">
          <div style="font-size:11px;font-weight:700;color:#475569;">${escapeHtml(m.sender_name)}</div>
          <div style="font-size:13px;color:#0f172a;margin-top:2px;">${escapeHtml(m.body)}</div>
        </div>`
    )
    .join('');

  const fromAddress = process.env.GMAIL_USER || 'support@adgodigital.co';

  try {
    await transporter.sendMail({
      from: `"ADGO Digital Live Desk" <${fromAddress}>`,
      to: recipientStr,
      replyTo: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(params.visitorEmail) ? params.visitorEmail : undefined,
      subject: `Live Chat Request: ${params.visitorName || 'Website Visitor'} (${params.sessionId})`,
      text: [
        'ADGO Digital — Live Agent Handoff Requested',
        '---------------------------------------------',
        `Session ID: ${params.sessionId}`,
        `Visitor Name: ${params.visitorName || 'Not provided'}`,
        `Visitor Email: ${params.visitorEmail || 'Not provided'}`,
        `WhatsApp / Phone: ${params.visitorWhatsapp || 'Not provided'}`,
        `Page URL: ${params.pageUrl || '/'}`,
        `Reason: ${params.reason || 'Requested live agent support'}`,
        '',
        'Recent Conversation:',
        transcriptLines || '(No prior messages)',
        '',
        `Join & Reply in Super Admin: ${adminJoinUrl}`,
      ].join('\n'),
      html: `
        <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;color:#0f172a;">
          <div style="background:#0f172a;color:#ffffff;padding:18px 22px;border-radius:10px 10px 0 0;">
            <div style="font-size:12px;letter-spacing:1px;text-transform:uppercase;color:#93c5fd;">ADGO Digital Live Desk</div>
            <h2 style="margin:6px 0 0;font-size:18px;">Visitor Waiting for Live Agent</h2>
          </div>
          <div style="padding:20px 22px;border:1px solid #e2e8f0;border-top:none;border-radius:0 0 10px 10px;background:#ffffff;">
            <table style="width:100%;border-collapse:collapse;font-size:13px;margin-bottom:16px;">
              <tr><td style="padding:4px 0;color:#64748b;width:130px;">Visitor</td><td style="font-weight:600;">${escapeHtml(params.visitorName || 'Website Visitor')}</td></tr>
              <tr><td style="padding:4px 0;color:#64748b;">Email</td><td>${escapeHtml(params.visitorEmail || 'Not provided')}</td></tr>
              <tr><td style="padding:4px 0;color:#64748b;">WhatsApp</td><td>${escapeHtml(params.visitorWhatsapp || 'Not provided')}</td></tr>
              <tr><td style="padding:4px 0;color:#64748b;">Page</td><td>${escapeHtml(params.pageUrl || '/')}</td></tr>
              <tr><td style="padding:4px 0;color:#64748b;">Request Note</td><td>${escapeHtml(params.reason || 'Live agent requested')}</td></tr>
            </table>
            <div style="font-size:12px;font-weight:700;text-transform:uppercase;color:#475569;margin-bottom:8px;">Recent Conversation</div>
            ${transcriptHtml || '<p style="font-size:13px;color:#64748b;">No prior messages.</p>'}
            <div style="margin-top:20px;">
              <a href="${escapeHtml(adminJoinUrl)}" style="display:inline-block;background:#1d4ed8;color:#ffffff;text-decoration:none;font-weight:700;font-size:13px;padding:12px 20px;border-radius:8px;">
                Join Live Chat in Super Admin
              </a>
            </div>
          </div>
        </div>
      `,
    });

    return {
      sent: true,
      recipient: recipientStr,
      status: `sent_to_${recipientStr}`,
      adminJoinUrl,
    };
  } catch (err) {
    console.error('Live agent email notification failed:', err);
    return {
      sent: false,
      recipient: recipientStr,
      status: `error: ${err instanceof Error ? err.message.slice(0, 100) : 'send_failed'}`,
      adminJoinUrl,
    };
  }
}

export async function sendTestAlertEmail(recipientOverride?: string): Promise<{
  sent: boolean;
  recipient: string;
  message: string;
}> {
  const recipients = recipientOverride && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipientOverride.trim())
    ? [recipientOverride.trim()]
    : await resolveNotifyRecipients();
  const recipientStr = recipients.join(', ');
  const transporter = createTransport();

  if (!transporter || !recipientStr) {
    return {
      sent: false,
      recipient: recipientStr || 'Not set',
      message: 'Configure GMAIL_USER and GMAIL_APP_PASSWORD (or SMTP_URL) in environment secrets to dispatch real Gmail notifications.',
    };
  }

  const fromAddress = process.env.GMAIL_USER || 'support@adgodigital.co';
  try {
    await transporter.sendMail({
      from: `"ADGO Digital Live Desk" <${fromAddress}>`,
      to: recipientStr,
      subject: 'ADGO Digital — Gmail Live Chat Alert Test',
      text: 'Your ADGO Digital Super Admin live-agent Gmail notification channel is connected and working.',
    });
    return {
      sent: true,
      recipient: recipientStr,
      message: `Test Gmail alert sent to ${recipientStr}.`,
    };
  } catch (err) {
    return {
      sent: false,
      recipient: recipientStr,
      message: err instanceof Error ? err.message : 'SMTP delivery failed.',
    };
  }
}

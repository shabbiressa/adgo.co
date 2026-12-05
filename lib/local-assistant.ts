import {dbQuery} from './db';
import {getSiteConfig} from './workflows';

interface AssistantReplyResult {
  reply: string;
  handoffSuggested: boolean;
  handoffReason: string;
}

function isRomanUrdu(text: string): boolean {
  return /\b(kya|hai|hain|chahiye|bata|batayen|batao|kaise|kitna|kitne|mein|hum|aap|mujhe|karna|karein|kaun|kahan|baat|se|ko|aur|bhai|sir)\b/i.test(
    text
  );
}

export async function generateBuiltInSiteReply(
  query: string,
  clientContext?: {
    fullName: string;
    businessName: string;
    subscriptions: Array<Record<string, unknown>>;
    invoices: Array<Record<string, unknown>>;
    projects: Array<Record<string, unknown>>;
  } | null
): Promise<AssistantReplyResult> {
  const q = query.trim();
  const ql = q.toLowerCase();
  const romanUrdu = isRomanUrdu(q);

  const [siteConfig, packages, services, portfolio, team, faqs] = await Promise.all([
    getSiteConfig(),
    dbQuery<{
      name: string;
      slug: string;
      tagline: string;
      monthly_price: number;
      currency: string;
      billing_frequency: string;
      deposit_percent: number;
      second_payment_days: number;
      deliverables_json: string;
    }>(
      'SELECT name, slug, tagline, monthly_price, currency, billing_frequency, deposit_percent, second_payment_days, deliverables_json FROM packages WHERE is_published = 1 ORDER BY sort_order ASC'
    ),
    dbQuery<{title: string; slug: string; short_description: string}>(
      'SELECT title, slug, short_description FROM service_pages WHERE is_published = 1 ORDER BY sort_order ASC'
    ),
    dbQuery<{title: string; category: string; client_industry: string; summary: string}>(
      'SELECT title, category, client_industry, summary FROM portfolio_projects WHERE is_published = 1 ORDER BY sort_order ASC LIMIT 6'
    ),
    dbQuery<{name: string; role_title: string; department: string}>(
      'SELECT name, role_title, department FROM team_members WHERE is_published = 1 ORDER BY sort_order ASC'
    ),
    dbQuery<{question: string; answer: string}>(
      'SELECT question, answer FROM faqs WHERE is_published = 1 ORDER BY sort_order ASC'
    ),
  ]);

  const phone = String(siteConfig.phone || '+92 333 6660781');
  const email = String(siteConfig.email || 'support@adgodigital.co');
  const address = String(
    siteConfig.address || 'Trade Center, Gulberg Greens Block B, Islamabad, Pakistan'
  );

  // 1. Live human agent handoff intent
  if (
    /(live\s*agent|human|real\s*person|representative|support\s*agent|speak\s*to|talk\s*to\s*(someone|team|admin|agent)|agent\s*se|insan|baat\s*karni|connect\s*me)/i.test(
      ql
    )
  ) {
    return {
      handoffSuggested: true,
      handoffReason: q,
      reply: romanUrdu
        ? 'Bilkul — aap abhi "Live Agent" form mein apna naam aur email/WhatsApp darj karein. Hamari team ko foran alert chala jayega aur hum isi chat mein live join kar ke aapka masla solve kar dein ge.'
        : 'Of course — please submit your name and email/WhatsApp in the Live Agent form above. Our team will be alerted immediately and join this live chat to assist you directly.',
    };
  }

  // 2. Authenticated Client Portal data query
  if (
    clientContext &&
    /(my\s*invoice|my\s*package|my\s*project|billing|payment\s*status|progress|due|contract)/i.test(ql)
  ) {
    const activeSub = clientContext.subscriptions[0];
    const primaryProj = clientContext.projects[0];
    const openInvoices = clientContext.invoices.filter((i) => i.status !== 'paid');
    return {
      handoffSuggested: false,
      handoffReason: '',
      reply: [
        `Workspace summary for ${clientContext.businessName}:`,
        activeSub
          ? `- Package: ${String(activeSub.package_name)} (${String(activeSub.currency)} ${Number(
              activeSub.monthly_price || 0
            ).toLocaleString()}/mo · Status: ${String(activeSub.status)})`
          : '- Package: Pending setup',
        primaryProj
          ? `- Project Progress: ${String(primaryProj.name)} (${Number(
              primaryProj.progress_percent || 0
            )}%)`
          : '',
        openInvoices.length > 0
          ? `- Open Invoices: ${openInvoices
              .map(
                (i) =>
                  `${String(i.invoice_number)} (${String(i.currency)} ${Math.max(
                    0,
                    Number(i.total_amount) - Number(i.paid_amount)
                  ).toLocaleString()} due ${String(i.due_date)})`
              )
              .join('; ')}`
          : '- Invoices: All current invoices are settled.',
        'Open the Payments & Invoices, Contracts, or Project Progress tabs in your dashboard for full details.',
      ]
        .filter(Boolean)
        .join('\n'),
    };
  }

  // 3. Pricing, packages, payments & installments
  if (
    /(price|pricing|package|plan|cost|fee|rate|budget|pkr|usd|installment|advance|deposit|payment|jazzcash|easypaisa|bank|kitna|kitne|charges)/i.test(
      ql
    )
  ) {
    const pkgLines = packages.map(
      (p) =>
        `• ${p.name}: ${p.currency} ${Number(p.monthly_price).toLocaleString()} (${p.billing_frequency.replace(
          '_',
          ' '
        )}) — ${p.deposit_percent}% advance / ${100 - p.deposit_percent}% due after ${
          p.second_payment_days
        } days`
    );
    const intro = romanUrdu
      ? 'ADGO Digital ke current growth packages aur payment schedule yeh hain:'
      : 'Here are ADGO Digital’s current packages and milestone payment terms:';
    const paymentNote = romanUrdu
      ? `Payment Methods: Bank Transfer, JazzCash (${phone}), aur Easypaisa (${phone}).\nOnboarding aur online booking ke liye /pricing ya /onboarding visit karein.`
      : `Accepted Payment Methods: Corporate Bank Transfer, JazzCash (${phone}), and Easypaisa (${phone}).\nVisit /pricing to compare tiers or /onboarding to start right away.`;
    return {
      handoffSuggested: false,
      handoffReason: '',
      reply: `${intro}\n\n${pkgLines.join('\n')}\n\n${paymentNote}`,
    };
  }

  // 4. AI Voice Agent
  if (/(voice\s*agent|voice\s*ai|inbound\s*call|call\s*bot|receptionist|appointment)/i.test(ql)) {
    return {
      handoffSuggested: false,
      handoffReason: '',
      reply: romanUrdu
        ? 'ADGO AI Voice Agent (/voice-agent) 24/7 inbound calls attend karta hai, leads qualify karta hai, appointments schedule karta hai aur aapke CRM/WhatsApp ke sath sync hota hai. Custom setup ke liye /onboarding ya Live Agent se baat karein.'
        : 'ADGO AI Voice Agents (/voice-agent) handle 24/7 inbound call answering, lead qualification, appointment booking, and CRM/calendar sync for clinics, real estate, restaurants, and service businesses. Visit /voice-agent or request a Live Agent for a tailored workflow.',
    };
  }

  // 5. Onboarding, contract & portal workflow
  if (/(onboard|how\s*to\s*start|get\s*started|contract|agreement|portal|dashboard|kaise\s*start|shuru)/i.test(ql)) {
    return {
      handoffSuggested: false,
      handoffReason: '',
      reply: romanUrdu
        ? 'Start karne ka process bohot asaan hai:\n1. /onboarding par apna package select karein aur business details fill karein.\n2. Electronic Service Agreement sign karein (PDF download foran milti hai).\n3. 50% advance installment invoice upload karein.\n4. Aapka private Client Portal (/client/dashboard) live tasks, encrypted Vault, aur reports ke sath active ho jata hai.'
        : 'Getting started takes just 4 steps at /onboarding:\n1. Select your package and submit your business brief.\n2. Electronically sign your automated Service Agreement (downloadable PDF).\n3. Submit your initial milestone installment.\n4. Your private Client Portal (/client/dashboard) activates with live tasks, encrypted Credentials Vault, Approvals, and daily/monthly reports.',
    };
  }

  // 6. Portfolio & case studies
  if (/(portfolio|case\s*stud|past\s*work|example|sample|clients\s*work|kaam)/i.test(ql)) {
    const lines = portfolio.map((p) => `• ${p.title} (${p.category} · ${p.client_industry}): ${p.summary}`);
    return {
      handoffSuggested: false,
      handoffReason: '',
      reply: `Featured ADGO Digital work (/portfolio):\n\n${lines.join('\n')}`,
    };
  }

  // 7. Team, office address, contact & markets
  if (/(team|leadership|staff|who\s*are\s*you|about|location|office|address|islamabad|contact|whatsapp|email|kahan|milein)/i.test(ql)) {
    const teamLines = team.slice(0, 5).map((m) => `• ${m.name} — ${m.role_title} (${m.department})`);
    return {
      handoffSuggested: false,
      handoffReason: '',
      reply: `ADGO (Pvt.) Ltd. operates from ${address}, serving Pakistan, the UK, US, and Europe.\n\nDirect Contact:\n• Phone & WhatsApp: ${phone}\n• Email: ${email}\n• Contact Page: /contact\n\nLeadership Team (/team):\n${teamLines.join('\n')}`,
    };
  }

  // 8. Match specific service pages
  const matchedServices = services.filter((s) => {
    const words = s.title.toLowerCase().split(/\s+/);
    return words.some((w) => w.length > 2 && ql.includes(w)) || ql.includes(s.slug.replace(/-/g, ' '));
  });
  if (matchedServices.length > 0 || /(service|seo|ads|meta|google|social|web|design|graphic|content|backlink)/i.test(ql)) {
    const targetList = (matchedServices.length > 0 ? matchedServices : services).slice(0, 6);
    const lines = targetList.map((s) => `• ${s.title} (/services/${s.slug}): ${s.short_description}`);
    return {
      handoffSuggested: false,
      handoffReason: '',
      reply: `${
        romanUrdu ? 'ADGO Digital ki relevant services yeh hain:' : 'Here are ADGO Digital’s relevant services:'
      }\n\n${lines.join('\n')}\n\nExplore all scopes at /services or click "Live Agent" to speak with our specialist.`,
    };
  }

  // 9. Match FAQs by keyword overlap
  const tokens = ql
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length > 3);
  let bestFaq: {question: string; answer: string; score: number} | null = null;
  for (const faq of faqs) {
    const hay = `${faq.question} ${faq.answer}`.toLowerCase();
    const score = tokens.reduce((acc, tok) => (hay.includes(tok) ? acc + 1 : acc), 0);
    if (score >= 2 && (!bestFaq || score > bestFaq.score)) {
      bestFaq = {...faq, score};
    }
  }
  if (bestFaq) {
    return {
      handoffSuggested: false,
      handoffReason: '',
      reply: `${bestFaq.question}\n\n${bestFaq.answer}`,
    };
  }

  // 10. Friendly greeting / general help fallback
  if (/^(hi|hello|hey|salam|assalam|aoa|hy|greetings)\b/i.test(ql)) {
    return {
      handoffSuggested: false,
      handoffReason: '',
      reply: romanUrdu
        ? `Wa Alaikum Assalam! Main ADGO Digital ka Chat Assistant hoon. Aap mujhse SEO, Paid Ads, Custom Websites, AI Voice Agent, Packages (/pricing), ya Onboarding (/onboarding) ke baare mein pooch sakte hain — ya "Live Agent" button daba kar hamari team se seedha baat karein.`
        : `Hello! I’m the ADGO Digital Assistant. Ask me about our SEO, Meta & Google Ads, Custom Web Development, AI Voice Agents (/voice-agent), Packages (/pricing), or Onboarding (/onboarding)—or click "Live Agent" to chat directly with our team.`,
    };
  }

  return {
    handoffSuggested: false,
    handoffReason: '',
    reply: romanUrdu
      ? `ADGO Digital full-service marketing, custom web engineering, aur AI Voice Automation (/voice-agent) provide karta hai. Aap services (/services), pricing packages (/pricing), portfolio (/portfolio), ya onboarding (/onboarding) ke baare mein pooch sakte hain—ya "Live Agent" par click karein taake hamara specialist join kare.`
      : `ADGO Digital offers full-stack SEO, Paid Advertising, Social Media, Custom Websites, and 24/7 AI Voice Agents (/voice-agent). You can ask about packages (/pricing), case studies (/portfolio), onboarding (/onboarding), or click "Live Agent" anytime to connect directly with our team at ${email} / ${phone}.`,
  };
}

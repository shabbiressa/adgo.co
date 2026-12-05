import {dbQuery} from './db';
import {getSiteConfig} from './workflows';

export async function buildSiteKnowledgeContext(): Promise<{
  siteConfig: Record<string, unknown>;
  knowledgePrompt: string;
}> {
  const [siteConfig, packages, services, portfolio, team, faqs, blogs] = await Promise.all([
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
      duration_months: number;
      services_json: string;
      deliverables_json: string;
    }>(
      'SELECT name, slug, tagline, monthly_price, currency, billing_frequency, deposit_percent, second_payment_days, duration_months, services_json, deliverables_json FROM packages WHERE is_published = 1 ORDER BY sort_order ASC'
    ),
    dbQuery<{
      title: string;
      slug: string;
      short_description: string;
    }>(
      'SELECT title, slug, short_description FROM service_pages WHERE is_published = 1 ORDER BY sort_order ASC'
    ),
    dbQuery<{
      title: string;
      category: string;
      client_industry: string;
      summary: string;
    }>(
      'SELECT title, category, client_industry, summary FROM portfolio_projects WHERE is_published = 1 ORDER BY sort_order ASC LIMIT 12'
    ),
    dbQuery<{
      name: string;
      role_title: string;
      department: string;
      bio: string;
    }>(
      'SELECT name, role_title, department, bio FROM team_members WHERE is_published = 1 ORDER BY sort_order ASC'
    ),
    dbQuery<{
      question: string;
      answer: string;
      category: string;
    }>(
      'SELECT question, answer, category FROM faqs WHERE is_published = 1 ORDER BY sort_order ASC'
    ),
    dbQuery<{
      title: string;
      slug: string;
      category: string;
      excerpt: string;
    }>(
      "SELECT title, slug, category, excerpt FROM blog_posts WHERE status = 'published' ORDER BY published_at DESC LIMIT 10"
    ),
  ]);

  const paymentMethods = (siteConfig.paymentMethods || {}) as Record<string, Record<string, unknown>>;

  const formattedPackages = packages.map((p) => {
    let deliverables: string[] = [];
    let includedServices: string[] = [];
    try {
      deliverables = JSON.parse(p.deliverables_json || '[]');
    } catch {
      deliverables = [];
    }
    try {
      includedServices = JSON.parse(p.services_json || '[]');
    } catch {
      includedServices = [];
    }
    return `- ${p.name} (${p.currency} ${Number(p.monthly_price).toLocaleString()}/${p.billing_frequency}, ${p.deposit_percent}% advance / remainder after ${p.second_payment_days} days): ${p.tagline}. Services: ${includedServices.join(', ')}. Deliverables: ${deliverables.join('; ')}`;
  });

  const formattedServices = services.map(
    (s) => `- ${s.title} (/services/${s.slug}): ${s.short_description}`
  );

  const formattedPortfolio = portfolio.map(
    (p) => `- ${p.title} (${p.category} · ${p.client_industry}): ${p.summary}`
  );

  const formattedTeam = team.map(
    (t) => `- ${t.name} — ${t.role_title} (${t.department}): ${t.bio}`
  );

  const formattedFaqs = faqs.map((f) => `Q: ${f.question}\nA: ${f.answer}`);

  const formattedBlogs = blogs.map(
    (b) => `- ${b.title} (/blog-details/${b.slug}, ${b.category}): ${b.excerpt}`
  );

  const knowledgePrompt = `
=== ADGO DIGITAL OFFICIAL KNOWLEDGE BASE ===
Company Name: ${siteConfig.brandName || 'ADGO Digital'} (ADGO Pvt. Ltd.)
Website: https://www.adgodigital.co/
Tagline: ${siteConfig.tagline || 'Full-Service Digital Marketing & Technology Agency'}
Headquarters Address: ${siteConfig.address || 'Trade Center, Gulberg Greens Block B, Islamabad, Pakistan'}
Support Email: ${siteConfig.email || 'support@adgodigital.co'}
Phone & WhatsApp: ${siteConfig.phone || '+92 333 6660781'} (wa.me/${siteConfig.whatsappNumber || '923336660781'})
Markets Served: ${Array.isArray(siteConfig.markets) ? siteConfig.markets.join(', ') : 'Pakistan, United States, United Kingdom, Europe, International'}
About Agency: ${siteConfig.aboutIntro || ''}
Mission: ${siteConfig.aboutMission || ''}

KEY WEBSITE ROUTES:
- Home: /
- About Us: /about-us
- All Services: /services
- AI Voice Agent (24/7 inbound/outbound AI call & booking automation): /voice-agent
- Portfolio & Case Studies: /portfolio
- Leadership & Team: /team
- Packages & Pricing: /pricing
- Insights Blog: /blog
- Start Onboarding & E-Sign Contract: /onboarding
- Client Portal Login: /login
- Contact Us ("Let's Talk"): /contact

SERVICE PACKAGES & PRICING:
${formattedPackages.join('\n')}

PAYMENT METHODS & INSTALLMENT TERMS:
- Split Milestone Schedule: Typically 50% advance at onboarding + 50% balance after 14 days (configurable per package), followed by monthly renewal.
- Bank Transfer: ${paymentMethods.bankTransfer?.bankName || 'Corporate Bank Transfer'} (${paymentMethods.bankTransfer?.accountTitle || 'ADGO Digital'})
- JazzCash: ${paymentMethods.jazzCash?.number || '+92 333 6660781'} (${paymentMethods.jazzCash?.accountTitle || 'ADGO Digital'})
- Easypaisa: ${paymentMethods.easypaisa?.number || '+92 333 6660781'} (${paymentMethods.easypaisa?.accountTitle || 'ADGO Digital'})
- Clients upload payment receipts inside Client Portal > Payments & Invoices, where admins verify payments and issue downloadable PDF invoices & signed service agreements.

SERVICES OFFERED:
${formattedServices.join('\n')}
- AI Voice Agent (/voice-agent): Automated inbound call answering, lead qualification, appointment booking, CRM/calendar sync, multilingual support (English, Urdu, regional accents) for clinics, real estate, home services, and e-commerce.

PORTFOLIO HIGHLIGHTS:
${formattedPortfolio.join('\n')}

TEAM & LEADERSHIP:
${formattedTeam.join('\n')}

FREQUENTLY ASKED QUESTIONS:
${formattedFaqs.join('\n\n')}

RECENT BLOG ARTICLES:
${formattedBlogs.join('\n')}

CLIENT PORTAL CAPABILITIES (/client/dashboard):
- Electronic Contract Signing & PDF Download (/onboarding)
- Project Progress & Trackers, Tasks, Daily/Monthly Performance Reports
- Client Approval Center for creatives, designs, and ad copy
- AES-256-GCM Encrypted Credentials Vault
- Direct Agency Messaging & Support Tickets
===========================================
`.trim();

  return {siteConfig, knowledgePrompt};
}

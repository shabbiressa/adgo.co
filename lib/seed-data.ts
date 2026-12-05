// Complete preserved URL inventory, service catalog, blog archive, packages, and CMS defaults for ADGO Digital.

export interface SeedServicePage {
  slug: string;
  parent_slug: string | null;
  title: string;
  short_description: string;
  overview: string;
  problems: string[];
  benefits: string[];
  features: string[];
  process: { step: string; detail: string }[];
  deliverables: string[];
  faqs: { q: string; a: string }[];
  meta_title: string;
  meta_description: string;
}

const PARENT_SERVICE_CATEGORIES: Array<{
  slug: string;
  title: string;
  short_description: string;
  overview: string;
  problems: string[];
  benefits: string[];
  features: string[];
  deliverables: string[];
  subservices: Array<{ slug: string; title: string; focus: string }>;
}> = [
  {
    slug: 'social-media-marketing',
    title: 'Social Media Marketing',
    short_description:
      'Strategic content calendars, community management, and paid social execution built for local and international brands.',
    overview:
      'We build consistent brand presence across Instagram, Facebook, LinkedIn, and TikTok with structured creative production, audience targeting, and measurable lead attribution.',
    problems: [
      'Inconsistent posting schedules with low organic reach',
      'Disconnected visual identity across social channels',
      'Followers that never convert into qualified sales inquiries',
    ],
    benefits: [
      'Dedicated monthly content calendar with client approval workflow',
      'Conversion-focused ad creatives and hook testing',
      'Weekly and monthly engagement and lead attribution reporting',
    ],
    features: [
      'Monthly content calendar & copywriting',
      'Short-form reels & carousel design',
      'Community inbox & comment moderation',
      'Meta Business Manager campaign alignment',
    ],
    deliverables: [
      'Brand-aligned graphic posts and reels',
      'Monthly content approval board',
      'Monthly performance & reach report',
    ],
    subservices: [
      { slug: 'content-creation', title: 'Content Creation', focus: 'Visual storytelling, copywriting, and platform-native post formats' },
      { slug: 'community-management', title: 'Community Management', focus: 'Active audience engagement, comment handling, and brand voice consistency' },
      { slug: 'social-media-advertising', title: 'Social Media Advertising', focus: 'Paid Meta, LinkedIn, and TikTok funnel campaigns' },
      { slug: 'influencer-marketing', title: 'Influencer Marketing', focus: 'Creator vetting, campaign coordination, and ROI tracking' },
      { slug: 'analytics-reporting', title: 'Analytics & Reporting', focus: 'Attribution tracking, audience insights, and monthly executive reports' },
    ],
  },
  {
    slug: 'ads-management',
    title: 'Ads Management',
    short_description:
      'Full-funnel Google Ads, Meta Ads, TikTok Ads, and retargeting campaigns engineered for qualified leads and ROAS.',
    overview:
      'Our performance media team manages keyword intent, audience segmentation, conversion tracking, and creative iteration across Google, Facebook, Instagram, and TikTok.',
    problems: [
      'High cost-per-lead with unverified conversion tracking',
      'Wasted ad spend on broad, unqualified audiences',
      'Ad fatigue from static, unoptimized creatives',
    ],
    benefits: [
      'Server-side and pixel conversion tracking setup',
      'Continuous A/B testing of hooks, headlines, and landing pages',
      'Transparent budget pacing and weekly cost-per-acquisition summaries',
    ],
    features: [
      'Google Search, Display & Performance Max',
      'Facebook & Instagram lead & catalog campaigns',
      'TikTok performance creative campaigns',
      'Multi-stage retargeting funnels',
    ],
    deliverables: [
      'Campaign architecture & pixel verification',
      'Weekly pacing & optimization updates',
      'Ad creative refresh & copy variants',
    ],
    subservices: [
      { slug: 'google-ads', title: 'Google Ads', focus: 'High-intent search, call-only, and Performance Max campaigns' },
      { slug: 'facebook-instagram-ads', title: 'Facebook & Instagram Ads', focus: 'Lead generation, WhatsApp click-to-chat, and e-commerce conversion ads' },
      { slug: 'tiktok-ads', title: 'TikTok Ads', focus: 'High-retention short-form video acquisition campaigns' },
      { slug: 'retargeting-campaigns', title: 'Retargeting Campaigns', focus: 'Dynamic cart recovery and warm-audience nurture sequences' },
      { slug: 'ad-creative-production', title: 'Ad Creative Production', focus: 'Scroll-stopping static and motion ad variants' },
    ],
  },
  {
    slug: 'websites-seo',
    title: 'Search Engine Optimization (SEO)',
    short_description:
      'Technical SEO, on-page architecture, authority backlinks, and Google Business Profile ranking for sustained organic growth.',
    overview:
      'We audit your crawl health, build search-intent content clusters, optimize Google Business Profile visibility, and earn authoritative backlinks without risky shortcuts.',
    problems: [
      'Invisible search rankings for commercial buyer keywords',
      'Slow page loads, broken canonicals, and crawl errors',
      'Weak local visibility on Google Maps and Business Profile',
    ],
    benefits: [
      'Preserved URL equity with clean schema & canonical structure',
      'Local pack optimization for Google Business Profile',
      'Monthly keyword ranking and organic conversion tracking',
    ],
    features: [
      'Comprehensive technical & Core Web Vitals audit',
      'Keyword gap analysis & search intent mapping',
      'Google Business Profile (GBP) optimization',
      'White-hat outreach & authoritative link building',
    ],
    deliverables: [
      'Technical SEO roadmap & schema markup',
      'Monthly on-page optimizations & backlink log',
      'Ranking & organic traffic report',
    ],
    subservices: [
      { slug: 'keyword-research', title: 'Keyword Research', focus: 'Commercial-intent search volume & competitor gap mapping' },
      { slug: 'on-page-seo', title: 'On-Page SEO', focus: 'Semantic headings, internal linking, metadata, and schema markup' },
      { slug: 'technical-seo', title: 'Technical SEO', focus: 'Core Web Vitals, crawl budget, sitemaps, and indexation hygiene' },
      { slug: 'link-building', title: 'Link Building', focus: 'Editorial digital PR and relevant authority backlink acquisition' },
      { slug: 'local-seo', title: 'Local SEO & Google Business Profile', focus: 'Google Maps pack ranking, citations, and local landing pages' },
    ],
  },
  {
    slug: 'digital-marketing-seo',
    title: 'Digital Marketing & Technical Content SEO',
    short_description:
      'Integrated multi-channel growth strategy uniting search content, paid acquisition, and conversion rate optimization.',
    overview:
      'Designed for ambitious businesses scaling across Pakistan, the UK, US, and Europe with cohesive acquisition funnels and technical content marketing.',
    problems: [
      'Siloed SEO and paid teams working without shared data',
      'Content that attracts readers but fails to generate pipeline',
    ],
    benefits: [
      'Unified search and paid acquisition attribution',
      'Conversion-engineered editorial content hubs',
    ],
    features: [
      'Technical content clusters & pillar pages',
      'Full-funnel attribution & CRM lead routing',
    ],
    deliverables: [
      'Quarterly growth roadmap',
      'Long-form SEO editorial assets',
    ],
    subservices: [
      { slug: 'technical-content-seo', title: 'Technical Content SEO', focus: 'Programmatic & editorial search hubs built for qualified organic demand' },
    ],
  },
  {
    slug: 'website-development',
    title: 'Website Development',
    short_description:
      'Fast, conversion-focused custom websites, e-commerce stores, and scalable CMS platforms built for Core Web Vitals.',
    overview:
      'We design and engineer custom React, Next.js, WordPress, and Shopify/WooCommerce platforms that load fast on mobile, rank cleanly in search, and convert visitors into leads.',
    problems: [
      'Bloated template sites that fail mobile Core Web Vitals',
      'Confusing navigation causing visitors to bounce before inquiring',
      'Unmaintained sites vulnerable to downtime or security gaps',
    ],
    benefits: [
      'Sub-second page transitions and SEO-ready semantic HTML',
      'Seamless CRM, WhatsApp, and payment gateway integrations',
      'Ongoing maintenance, backups, and security updates',
    ],
    features: [
      'Custom responsive frontend & backend architecture',
      'E-commerce checkout & inventory systems',
      'CMS setup for non-technical team updates',
      'Performance & accessibility optimization',
    ],
    deliverables: [
      'Production-ready responsive web application',
      'Admin CMS & SEO metadata controls',
      'Post-launch warranty & maintenance plan',
    ],
    subservices: [
      { slug: 'custom-website-design', title: 'Custom Website Design', focus: 'Tailored brand-first web interfaces built for conversion' },
      { slug: 'e-commerce-development', title: 'E-Commerce Development', focus: 'High-converting online storefronts with local & global payment gateways' },
      { slug: 'cms-development', title: 'CMS Development', focus: 'Manageable WordPress and headless CMS publishing workflows' },
      { slug: 'responsive-design', title: 'Responsive Design', focus: 'Mobile-first layouts engineered for every viewport' },
      { slug: 'maintenance-support', title: 'Maintenance & Support', focus: 'Uptime monitoring, backups, and ongoing feature enhancements' },
    ],
  },
  {
    slug: 'web-design-development',
    title: 'Web Design & E-Commerce Solutions',
    short_description:
      'End-to-end web architecture, WordPress/CMS builds, and high-converting e-commerce systems.',
    overview:
      'Complete web design and e-commerce engineering tailored for retail, hospitality, clinics, real estate, and SaaS companies.',
    problems: [
      'Low checkout completion rates on mobile devices',
      'Difficulty updating products, landing pages, and pricing',
    ],
    benefits: [
      'Streamlined checkout UX and speed optimization',
      'Structured product schema for Google Shopping & organic search',
    ],
    features: [
      'WordPress & headless CMS architecture',
      'Payment & shipping API integrations',
    ],
    deliverables: [
      'Custom storefront or corporate site',
      'Speed & SEO baseline audit',
    ],
    subservices: [
      { slug: 'e-commerce-website-solutions', title: 'E-Commerce Website Solutions', focus: 'End-to-end digital retail platforms' },
      { slug: 'wordpress-cms-development', title: 'WordPress CMS Development', focus: 'Custom themes, clean plugins, and editorial workflows' },
      { slug: 'website-performance-user-experience', title: 'Website Performance & UX', focus: 'Core Web Vitals tuning and conversion path optimization' },
      { slug: 'custom-website-development', title: 'Custom Website Development', focus: 'Full-stack TypeScript & React web applications' },
      { slug: 'e-commerce-solutions', title: 'E-Commerce Growth Systems', focus: 'Storefront optimization and catalog automation' },
    ],
  },
  {
    slug: 'branding-identity',
    title: 'Branding & Identity',
    short_description:
      'Distinctive visual identities, brand strategy, messaging frameworks, and comprehensive design guidelines.',
    overview:
      'We craft memorable brand systems that command trust across digital storefronts, packaging, pitch decks, and social channels.',
    problems: [
      'Generic visual identity indistinguishable from competitors',
      'Inconsistent typography, color usage, and brand messaging',
    ],
    benefits: [
      'Cohesive visual language ready for print and digital',
      'Clear positioning and messaging framework for sales teams',
    ],
    features: [
      'Brand positioning & voice architecture',
      'Logo suite, typography & color systems',
      'Comprehensive brand guidelines handbook',
    ],
    deliverables: [
      'Vector logo package & brand book PDF',
      'Social & stationery templates',
    ],
    subservices: [
      { slug: 'brand-messaging-storytelling', title: 'Brand Messaging & Storytelling', focus: 'Clear positioning statements and narrative frameworks' },
      { slug: 'marketing-brand-assets', title: 'Marketing & Brand Assets', focus: 'Cohesive collateral for sales and campaigns' },
      { slug: 'brand-strategy-positioning', title: 'Brand Strategy & Positioning', focus: 'Market differentiation and audience resonance' },
      { slug: 'logo-visual-identity-system', title: 'Logo & Visual Identity System', focus: 'Scalable marks, color tokens, and typographic hierarchy' },
      { slug: 'brand-guidelines-design-assets', title: 'Brand Guidelines & Design Assets', focus: 'Production-ready usage rules for internal and external teams' },
    ],
  },
  {
    slug: 'graphic-designing',
    title: 'Graphic Designing',
    short_description:
      'High-impact social creatives, print collateral, packaging design, and conversion-focused marketing graphics.',
    overview:
      'Dedicated creative production delivering campaign visuals, menus, brochures, packaging, and digital ad assets on reliable turnarounds.',
    problems: [
      'Slow design turnarounds delaying campaign launches',
      'Unpolished graphics hurting perceived brand credibility',
    ],
    benefits: [
      'Fast revision cycles through the Client Approval Center',
      'Print-ready and platform-sized exports included',
    ],
    features: [
      'Digital ad & social graphic packs',
      'Print brochures, menus & packaging',
      'Custom illustration & presentation decks',
    ],
    deliverables: [
      'Editable source files & print/web exports',
      'Client approval previews',
    ],
    subservices: [
      { slug: 'logo-design', title: 'Logo Design', focus: 'Distinctive brand marks and responsive logotypes' },
      { slug: 'branding-identity', title: 'Brand Collateral Design', focus: 'Stationery, signage, and cohesive touchpoints' },
      { slug: 'print-design', title: 'Print Design', focus: 'Menus, flyers, banners, and exhibition collateral' },
      { slug: 'digital-graphics', title: 'Digital Graphics', focus: 'Social carousels, display banners, and email headers' },
      { slug: 'packaging-design', title: 'Packaging Design', focus: 'Retail-ready dielines, labels, and unboxing experiences' },
    ],
  },
  {
    slug: 'ui-ux-experience-design',
    title: 'UI/UX Design',
    short_description:
      'User research, wireframing, design systems, and interactive prototypes engineered for clarity and conversion.',
    overview:
      'We architect intuitive SaaS dashboards, mobile apps, and commercial websites backed by usability heuristics and modular design tokens.',
    problems: [
      'Complex user flows causing drop-offs during onboarding',
      'Fragmented UI components slowing down engineering teams',
    ],
    benefits: [
      'Developer-ready Figma component libraries',
      'Accessible WCAG AA compliant interfaces',
    ],
    features: [
      'Information architecture & user journeys',
      'Interactive Figma prototypes',
      'Design systems & handoff documentation',
    ],
    deliverables: [
      'Wireframes & high-fidelity UI screens',
      'Reusable component specifications',
    ],
    subservices: [
      { slug: 'product-ux-architecture', title: 'Product UX Architecture', focus: 'End-to-end SaaS workflows, information hierarchy, and usability optimization' },
    ],
  },
  {
    slug: 'ai-voice-agents-automation',
    title: 'AI Voice Agents & Automation',
    short_description:
      '24/7 intelligent voice and chat agents for inbound calls, lead qualification, appointment booking, and CRM workflows.',
    overview:
      'Eliminate missed customer calls and slow lead follow-ups with custom AI voice receptionists and automated booking pipelines integrated with your calendar and CRM.',
    problems: [
      'Missed after-hours calls costing high-value bookings',
      'Manual lead qualification draining front-desk staff time',
    ],
    benefits: [
      'Instant response in natural conversational speech',
      'Direct calendar booking and WhatsApp/CRM handoff',
    ],
    features: [
      'Inbound AI phone reception & routing',
      'Automated lead qualification scripts',
      'Appointment scheduling & reminder workflows',
    ],
    deliverables: [
      'Custom trained voice/chat workflow',
      'Call transcript & booking dashboard',
    ],
    subservices: [
      { slug: 'automated-customer-support-responses', title: 'Automated Customer Support Responses', focus: 'Instant FAQ resolution and smart ticket escalation' },
      { slug: 'lead-qualification-call-handling', title: 'Lead Qualification & Call Handling', focus: 'Automated intake, scoring, and warm sales transfer' },
      { slug: 'appointment-booking-follow-ups', title: 'Appointment Booking & Follow-Ups', focus: 'Calendar-synced scheduling for clinics, salons, and agencies' },
      { slug: 'business-process-workflow-automation', title: 'Business Process & Workflow Automation', focus: 'CRM, invoice, and notification automation pipelines' },
      { slug: 'inbound-phone-agent', title: 'Inbound Phone Agent', focus: '24/7 natural-voice call answering and routing' },
    ],
  },
  {
    slug: 'videography-and-editing',
    title: 'Video Editing & Production',
    short_description:
      'Short-form social reels, corporate brand films, promotional video ads, and crisp post-production.',
    overview:
      'Turn raw footage or studio shoots into high-retention reels, YouTube explainers, and paid ad video creatives with clean motion graphics and sound design.',
    problems: [
      'Low watch-time on social reels and video ads',
      'Inconsistent pacing, captions, and audio quality',
    ],
    benefits: [
      'Hook-first editing engineered for social retention',
      'Multi-aspect exports (9:16, 16:9, 1:1) ready for publishing',
    ],
    features: [
      'Dynamic captions & motion callouts',
      'Color grading & audio mastering',
      'Direct-response ad variations',
    ],
    deliverables: [
      'Mastered video exports across formats',
      'Revision rounds in Client Approval Center',
    ],
    subservices: [
      { slug: 'corporate-videos', title: 'Corporate Videos', focus: 'Executive profiles, company stories, and facility showcases' },
      { slug: 'promotional-videos', title: 'Promotional Videos', focus: 'Product launches and high-converting campaign trailers' },
      { slug: 'social-media-reels', title: 'Social Media Reels', focus: 'Vertical short-form edits built for Instagram, TikTok, and Shorts' },
      { slug: 'event-coverage', title: 'Event Coverage', focus: 'Highlight reels and multi-camera post-production' },
      { slug: 'post-production-editing', title: 'Post-Production Editing', focus: 'Color grading, sound mixing, and motion graphics' },
    ],
  },
  {
    slug: 'app-development',
    title: 'App Development',
    short_description:
      'Native iOS, Android, and cross-platform mobile applications engineered for speed, reliability, and retention.',
    overview:
      'From MVP validation to enterprise mobile ecosystems, we build secure iOS and Android apps with clean APIs, push notifications, and App Store optimization.',
    problems: [
      'Sluggish hybrid apps with poor user retention',
      'Disconnected mobile backends lacking real-time sync',
    ],
    benefits: [
      'Shared or native architectures tailored to budget and scale',
      'End-to-end App Store and Google Play launch management',
    ],
    features: [
      'iOS & Android native or React Native / Flutter builds',
      'Secure authentication & payment integration',
      'App Store Optimization (ASO)',
    ],
    deliverables: [
      'Production iOS & Android builds',
      'Backend API documentation & admin portal',
    ],
    subservices: [
      { slug: 'ios-app-development', title: 'iOS App Development', focus: 'Swift & SwiftUI applications built for Apple ecosystems' },
      { slug: 'android-app-development', title: 'Android App Development', focus: 'Kotlin & Jetpack Compose applications for global Android reach' },
      { slug: 'cross-platform-development', title: 'Cross-Platform Development', focus: 'Unified codebase delivery for rapid iOS and Android launches' },
      { slug: 'uiux-design', title: 'Mobile UI/UX Design', focus: 'Thumb-friendly navigation and native interaction patterns' },
      { slug: 'app-store-optimization', title: 'App Store Optimization', focus: 'Keyword metadata, screenshots, and conversion optimization' },
    ],
  },
  {
    slug: 'custom-software-cloud',
    title: 'Custom Software & Cloud',
    short_description:
      'Bespoke SaaS platforms, internal ERPs, API integrations, and scalable cloud architectures built in TypeScript.',
    overview:
      'Replace fragmented spreadsheets with custom web software, automated billing portals, role-based team dashboards, and secure API microservices.',
    problems: [
      'Manual operations scattered across disconnected tools',
      'Off-the-shelf SaaS software failing to match business workflows',
    ],
    benefits: [
      'Full ownership of custom source code and database schema',
      'Role-based access control and audit-logged workflows',
    ],
    features: [
      'Custom CRM, ERP & client portal systems',
      'REST & webhook microservices',
      'Cloud deployment & database architecture',
    ],
    deliverables: [
      'Production web application & database schema',
      'Deployment & technical documentation',
    ],
    subservices: [
      { slug: 'api-microservices-architecture', title: 'API & Microservices Architecture', focus: 'Resilient backend integrations and automated workflow services' },
    ],
  },
];

export const SEED_SERVICES: SeedServicePage[] = (() => {
  const result: SeedServicePage[] = [];
  for (const cat of PARENT_SERVICE_CATEGORIES) {
    result.push({
      slug: cat.slug,
      parent_slug: null,
      title: cat.title,
      short_description: cat.short_description,
      overview: cat.overview,
      problems: cat.problems,
      benefits: cat.benefits,
      features: cat.features,
      process: [
        { step: '01. Discovery & Audit', detail: 'Benchmark existing assets, market demand, and conversion gaps.' },
        { step: '02. Strategy & Blueprint', detail: 'Define deliverables, tracking KPIs, and milestone schedule.' },
        { step: '03. Production & Launch', detail: 'Execute creative, technical, and campaign assets with client approval.' },
        { step: '04. Optimization & Reporting', detail: 'Publish transparent daily, weekly, and monthly performance reports.' },
      ],
      deliverables: cat.deliverables,
      faqs: [
        {
          q: `How quickly can ADGO Digital launch ${cat.title}?`,
          a: 'Onboarding and initial strategy kickoff begin immediately upon agreement signing, with first deliverables scheduled in week one.',
        },
        {
          q: 'How do I track progress and approve work?',
          a: 'Every client receives private access to the ADGO Client Dashboard with live task tracking, daily/weekly/monthly reports, and an interactive Approval Center.',
        },
      ],
      meta_title: `${cat.title} | Adgo Digital`,
      meta_description: cat.short_description,
    });

    for (const sub of cat.subservices) {
      result.push({
        slug: `${cat.slug}/${sub.slug}`,
        parent_slug: cat.slug,
        title: sub.title,
        short_description: sub.focus,
        overview: `${sub.title} at ADGO Digital delivers ${sub.focus.toLowerCase()}, integrated directly into your client portal for transparent tracking and measurable outcomes.`,
        problems: cat.problems,
        benefits: cat.benefits,
        features: [sub.focus, ...cat.features.slice(0, 3)],
        process: [
          { step: '01. Scope & Baseline', detail: `Audit current ${sub.title.toLowerCase()} readiness and competitor benchmarks.` },
          { step: '02. Implementation', detail: `Deploy tailored ${sub.title.toLowerCase()} deliverables with milestone visibility.` },
          { step: '03. Review & Refine', detail: 'Iterate using client feedback in the Approval Center and live analytics.' },
        ],
        deliverables: cat.deliverables,
        faqs: [
          {
            q: `Is ${sub.title} included in monthly packages?`,
            a: 'Yes. You can bundle this capability inside a Growth or Accelerator package, or commission a tailored scope.',
          },
        ],
        meta_title: `${sub.title} — ${cat.title} | Adgo Digital`,
        meta_description: `${sub.title}: ${sub.focus}. Managed transparently through the ADGO Digital platform.`,
      });
    }
  }
  return result;
})();

export const SEED_BLOG_POSTS = [
  {
    slug: 'low-organic-traffic-how-seo-helps-businesses-get-found',
    title: 'Low Organic Traffic? How Structured SEO Helps Businesses Get Found',
    category: 'SEO',
    reading_time: '6 min read',
    published_at: '2026-09-29',
    excerpt: 'Why technically sound site architecture, commercial keyword mapping, and authoritative links turn quiet websites into steady inbound channels.',
  },
  {
    slug: 'low-organic-traffic-how-content-marketing-improves-visibility',
    title: 'Low Organic Traffic? How Content Marketing Improves Search Visibility',
    category: 'Content Marketing',
    reading_time: '5 min read',
    published_at: '2026-09-29',
    excerpt: 'Building topical authority clusters that answer real buyer objections and rank for high-intent search queries.',
  },
  {
    slug: 'low-social-media-engagement-improve-business-results-in-pakistan',
    title: 'Low Social Media Engagement? How to Improve Business Results in Pakistan',
    category: 'Social Media',
    reading_time: '5 min read',
    published_at: '2026-09-28',
    excerpt: 'Practical creative frameworks for Instagram Reels, Facebook lead ads, and localized Urdu/English messaging that drives real inquiries.',
  },
  {
    slug: 'poor-lead-follow-up-ai-voice-agents-automate-customer-responses',
    title: 'Poor Lead Follow-Up? How AI Voice Agents Automate Customer Responses',
    category: 'AI & Automation',
    reading_time: '6 min read',
    published_at: '2026-09-29',
    excerpt: 'How sub-minute automated voice and WhatsApp response workflows capture leads before prospects move to competitors.',
  },
  {
    slug: 'poor-video-quality-improve-digital-marketing-results-with-editing',
    title: 'Poor Video Quality? Improve Digital Marketing Results with Editing',
    category: 'Video Production',
    reading_time: '4 min read',
    published_at: '2026-09-26',
    excerpt: 'Why first-three-second visual hooks, crisp audio mastering, and structured pacing transform paid ad retention.',
  },
  {
    slug: 'weak-online-presence-graphic-design-for-brand-visibility',
    title: 'Weak Online Presence? Strategic Graphic Design for Brand Visibility',
    category: 'Design',
    reading_time: '5 min read',
    published_at: '2026-09-25',
    excerpt: 'Replacing inconsistent templates with disciplined typographic and color systems that command customer trust.',
  },
  {
    slug: 'outdated-software-how-custom-solutions-improve-business-efficiency',
    title: 'Outdated Software? How Custom Solutions Improve Business Efficiency',
    category: 'Custom Software',
    reading_time: '7 min read',
    published_at: '2026-09-23',
    excerpt: 'When spreadsheets and disconnected tools create operational bottlenecks, custom web portals pay for themselves.',
  },
  {
    slug: 'missed-customer-calls-how-ai-voice-agents-help-businesses',
    title: 'Missed Customer Calls? How AI Voice Agents Help Service Businesses',
    category: 'AI & Automation',
    reading_time: '5 min read',
    published_at: '2026-09-22',
    excerpt: 'Clinics, restaurants, and real estate teams lose leads after hours—see how automated call handling books appointments 24/7.',
  },
  {
    slug: 'confusing-website-design-how-ux-improves-customer-experience',
    title: 'Confusing Website Design? How UX Improves Customer Experience',
    category: 'UI/UX Design',
    reading_time: '5 min read',
    published_at: '2026-09-19',
    excerpt: 'Clear information hierarchy, fast mobile navigation, and friction-free forms increase inquiry conversion rates.',
  },
  {
    slug: 'low-website-conversions-how-better-design-turns-visits-into-leads',
    title: 'Low Website Conversions? How Better Design Turns Visits into Leads',
    category: 'Conversion Optimization',
    reading_time: '6 min read',
    published_at: '2026-09-19',
    excerpt: 'Diagnosing why paid traffic bounces and structuring landing pages around clear proof and direct action.',
  },
  {
    slug: 'low-google-rankings-how-seo-improves-business-visibility-in-pakistan',
    title: 'Low Google Rankings? How Local SEO Improves Visibility in Pakistan',
    category: 'Local SEO',
    reading_time: '6 min read',
    published_at: '2026-09-19',
    excerpt: 'Optimizing Google Business Profiles, regional city pages, and structured schema to win local search intent.',
  },
  {
    slug: 'why-poor-brand-identity-can-damage-customer-perception',
    title: 'Why Poor Brand Identity Can Damage Customer Perception',
    category: 'Branding',
    reading_time: '4 min read',
    published_at: '2026-09-17',
    excerpt: 'First impressions happen in milliseconds. Learn how visual cohesion shapes perceived reliability and pricing power.',
  },
  {
    slug: 'how-professional-video-editing-improves-business-marketing-in-islamabad',
    title: 'How Professional Video Editing Improves Business Marketing in Islamabad',
    category: 'Video Production',
    reading_time: '5 min read',
    published_at: '2026-09-17',
    excerpt: 'Showcasing local hospitality, real estate, and retail brands with clean storytelling built for social feeds.',
  },
  {
    slug: 'poor-ad-creatives-graphic-design-can-improve-digital-marketing-results',
    title: 'Poor Ad Creatives? How Graphic Design Improves Paid Media Results',
    category: 'Paid Ads',
    reading_time: '5 min read',
    published_at: '2026-09-17',
    excerpt: 'Ad targeting is increasingly automated—your creative clarity and offer hierarchy are now your biggest levers.',
  },
  {
    slug: 'weak-social-media-results-how-marketing-builds-customer-engagements',
    title: 'Weak Social Media Results? Building Meaningful Customer Engagement',
    category: 'Social Media',
    reading_time: '5 min read',
    published_at: '2026-09-16',
    excerpt: 'Moving beyond vanity likes to comments, saves, WhatsApp inquiries, and repeat customer retention.',
  },
  {
    slug: 'low-online-visibility-how-digital-marketing-helps-businesses-grow',
    title: 'Low Online Visibility? How Full-Funnel Digital Marketing Drives Growth',
    category: 'Digital Strategy',
    reading_time: '6 min read',
    published_at: '2026-09-16',
    excerpt: 'Connecting search intent, social proof, and retargeting campaigns into a predictable growth system.',
  },
  {
    slug: 'why-your-real-estate-website-gets-traffic-but-no-leads',
    title: 'Why Your Real Estate Website Gets Traffic But No Qualified Leads',
    category: 'Industry Insights',
    reading_time: '6 min read',
    published_at: '2026-09-16',
    excerpt: 'Fixing slow property galleries, buried WhatsApp CTAs, and missing neighborhood search pages.',
  },
  {
    slug: 'why-your-business-needs-a-custom-website-for-growth-and-success',
    title: 'Why Your Business Needs a Custom Website for Sustainable Growth',
    category: 'Web Development',
    reading_time: '5 min read',
    published_at: '2026-09-02',
    excerpt: 'Comparing generic templates against performance-tuned custom web applications engineered for speed and SEO.',
  },
];

export const SEED_PACKAGES = [
  {
    id: 'pkg_starter_growth',
    slug: 'starter-growth',
    name: 'Starter Growth',
    tagline: 'For local businesses, clinics & restaurants establishing consistent demand',
    monthly_price: 40000,
    currency: 'PKR',
    billing_frequency: 'monthly',
    deposit_percent: 50,
    second_payment_days: 14,
    duration_months: 3,
    social_posts_count: 12,
    ad_management: 1,
    seo_included: 0,
    gmb_included: 1,
    website_included: 0,
    included_ad_spend: 'Client-funded (separate)',
    services: [
      'Social Media Marketing',
      'Google Business Profile SEO',
      'Facebook & Instagram Ads',
      'Graphic Design',
    ],
    deliverables: [
      '12 custom social media posts & reels per month',
      'Google Business Profile optimization & weekly updates',
      'Meta Lead / WhatsApp Ads setup & management',
      'Weekly progress & monthly performance report',
      'Client portal access & approval workflow',
    ],
    terms_summary: '50% advance upon onboarding, remaining 50% due in 14 days. Monthly renewal thereafter.',
    is_featured: 0,
    is_published: 1,
    sort_order: 1,
  },
  {
    id: 'pkg_business_accelerator',
    slug: 'business-accelerator',
    name: 'Business Accelerator',
    tagline: 'For scaling brands combining full-funnel SEO, paid ads & social growth',
    monthly_price: 85000,
    currency: 'PKR',
    billing_frequency: 'monthly',
    deposit_percent: 50,
    second_payment_days: 14,
    duration_months: 3,
    social_posts_count: 20,
    ad_management: 1,
    seo_included: 1,
    gmb_included: 1,
    website_included: 1,
    included_ad_spend: 'Client-funded (multi-channel)',
    services: [
      'Website SEO',
      'Google Business Profile SEO',
      'Backlink Building',
      'Social Media Marketing',
      'Facebook & Instagram Ads',
      'Google Ads Management',
      'Content Creation',
    ],
    deliverables: [
      '20 social posts + 4 edited reels per month',
      'Technical & on-page website SEO + monthly backlinks',
      'Google Ads & Meta Ads full-funnel management',
      'Landing page conversion optimization & maintenance',
      'Daily work log, weekly digest & monthly executive PDF report',
    ],
    terms_summary: '50% advance upon onboarding, remaining 50% due in 14 days. Priority project manager assigned.',
    is_featured: 1,
    is_published: 1,
    sort_order: 2,
  },
  {
    id: 'pkg_enterprise_scale',
    slug: 'enterprise-scale',
    name: 'Enterprise Digital & AI Suite',
    tagline: 'For e-commerce stores, real estate & multi-market international teams',
    monthly_price: 165000,
    currency: 'PKR',
    billing_frequency: 'monthly',
    deposit_percent: 50,
    second_payment_days: 14,
    duration_months: 6,
    social_posts_count: 30,
    ad_management: 1,
    seo_included: 1,
    gmb_included: 1,
    website_included: 1,
    included_ad_spend: 'Multi-region campaign management',
    services: [
      'Website Development',
      'E-commerce Development',
      'Website SEO',
      'Backlink Building',
      'Social Media Marketing',
      'Facebook & Instagram Ads',
      'AI Voice Agents & Automation',
      'Video Editing',
    ],
    deliverables: [
      '30 social creatives + 8 short-form commercial videos',
      'Full custom web / e-commerce feature sprints',
      'AI Voice Agent & automated WhatsApp lead qualification',
      'International multi-market SEO & paid acquisition',
      'Dedicated cross-functional pod & daily sprint updates',
    ],
    terms_summary: '50% advance upon onboarding, remaining 50% due in 14 days. Custom SLA included.',
    is_featured: 0,
    is_published: 1,
    sort_order: 3,
  },
  {
    id: 'pkg_custom_web_build',
    slug: 'custom-website-launch',
    name: 'Custom Website & Brand Launch',
    tagline: 'One-time high-conversion website, brand identity & SEO foundation',
    monthly_price: 120000,
    currency: 'PKR',
    billing_frequency: 'one_time',
    deposit_percent: 50,
    second_payment_days: 14,
    duration_months: 1,
    social_posts_count: 0,
    ad_management: 0,
    seo_included: 1,
    gmb_included: 1,
    website_included: 1,
    included_ad_spend: 'Not applicable (one-time build)',
    services: [
      'Website Development',
      'UI/UX Design',
      'Branding & Identity',
      'Website SEO',
    ],
    deliverables: [
      'Custom responsive Next.js or WordPress build',
      'Brand visual system & typography guidelines',
      'Technical SEO, XML sitemap & Schema.org markup',
      '30-day post-launch warranty & training',
    ],
    terms_summary: '50% mobilization deposit, remaining 50% due on staging sign-off / day 14.',
    is_featured: 0,
    is_published: 1,
    sort_order: 4,
  },
];

export const SEED_PORTFOLIO = [
  {
    id: 'port_1',
    slug: 'multi-location-clinic-booking-engine',
    title: 'Multi-Location Medical Clinic Booking & Local SEO Architecture',
    category: 'Healthcare & Clinics',
    client_industry: 'Healthcare',
    summary: 'Redesigned appointment booking flow, structured Google Business Profiles across branches, and launched AI call-handling workflows.',
    challenge: 'Patients struggled to book appointments on mobile and after-hours clinic inquiries went unanswered.',
    solution: 'Built a sub-second responsive booking web portal paired with Local SEO schema and automated WhatsApp confirmation templates.',
    before_after: [
      { label: 'Mobile Booking Flow', before: '5-step desktop form', after: '2-tap mobile scheduler' },
      { label: 'Local Search Visibility', before: 'Unstructured branch pages', after: 'Schema-verified location hubs' },
    ],
    technologies: ['Next.js', 'TypeScript', 'Local SEO Schema', 'WhatsApp API'],
    is_featured: 1,
    sort_order: 1,
  },
  {
    id: 'port_2',
    slug: 'artisan-leather-ecommerce-storefront',
    title: 'International D2C Leather Goods E-Commerce Platform',
    category: 'E-Commerce',
    client_industry: 'Retail & Fashion',
    summary: 'Engineered a multi-currency e-commerce storefront targeting the UK, US, and Europe alongside Meta catalog retargeting.',
    challenge: 'Legacy storefront suffered slow mobile checkout and high cart abandonment from international buyers.',
    solution: 'Streamlined product discovery, optimized Core Web Vitals, and deployed dynamic catalog retargeting.',
    before_after: [
      { label: 'Checkout Experience', before: '3-page legacy checkout', after: 'Single-screen express checkout' },
      { label: 'Product Discovery', before: 'Unindexed image galleries', after: 'Rich product schema & filtering' },
    ],
    technologies: ['React', 'Tailwind CSS', 'Meta Conversions API', 'Google Shopping'],
    is_featured: 1,
    sort_order: 2,
  },
  {
    id: 'port_3',
    slug: 'islamabad-real-estate-lead-portal',
    title: 'Real Estate Property Discovery & Qualified Lead Funnel',
    category: 'Real Estate',
    client_industry: 'Real Estate',
    summary: 'Replaced static PDF brochures with interactive project pages, instant budget qualification, and CRM lead routing.',
    challenge: 'High ad spend generated unqualified inquiries without budget or timeline context.',
    solution: 'Implemented high-intent search landing pages, gated floorplan downloads, and instant sales team notifications.',
    before_after: [
      { label: 'Inquiry Quality', before: 'Unfiltered phone calls', after: 'Budget & project-tagged CRM leads' },
      { label: 'Page Speed', before: 'Heavy unoptimized brochures', after: 'Instant web spec sheets' },
    ],
    technologies: ['Next.js', 'Google Ads', 'CRM Automation', 'Technical SEO'],
    is_featured: 1,
    sort_order: 3,
  },
];

export const SEED_TEAM = [
  {
    id: 'team_1',
    name: 'Usman Tariq',
    role_title: 'Managing Director & Growth Architect',
    department: 'Leadership',
    bio: 'Leads agency strategy, multi-market client expansion across Pakistan, UK, US & Europe, and enterprise digital roadmaps.',
    sort_order: 1,
  },
  {
    id: 'team_2',
    name: 'Ayesha Siddiqui',
    role_title: 'Head of SEO & Search Strategy',
    department: 'Search & Content',
    bio: 'Specializes in technical SEO migrations, URL preservation, structured schema, and local Google Business Profile growth.',
    sort_order: 2,
  },
  {
    id: 'team_3',
    name: 'Hamza Raza',
    role_title: 'Lead Full-Stack & AI Engineer',
    department: 'Engineering',
    bio: 'Architects Next.js web applications, custom SaaS client portals, secure databases, and AI voice automation agents.',
    sort_order: 3,
  },
  {
    id: 'team_4',
    name: 'Zainab Malik',
    role_title: 'Creative & Performance Media Lead',
    department: 'Creative & Paid Ads',
    bio: 'Directs brand identity systems, high-retention video reels, and Meta & Google Ads acquisition funnels.',
    sort_order: 4,
  },
];

export const SEED_FAQS = [
  {
    id: 'faq_1',
    question: 'How does ADGO Digital structure monthly package payments?',
    answer: 'By default, packages use a 50% advance payment at onboarding, with the remaining 50% due 14 days later. Subsequent monthly renewals follow your agreed start date. All schedules are transparent inside your Client Dashboard.',
    category: 'Billing',
    sort_order: 1,
  },
  {
    id: 'faq_2',
    question: 'What happens immediately after I purchase a package?',
    answer: 'You complete your business onboarding form, digitally sign your generated PDF Service Agreement, and gain instant access to your private Client Dashboard with your initial invoice, project roadmap, and assigned project manager.',
    category: 'Onboarding',
    sort_order: 2,
  },
  {
    id: 'faq_3',
    question: 'Can ADGO Digital redesign our website without losing Google rankings?',
    answer: 'Yes. We preserve every indexed URL slug, migrate canonical tags, maintain XML sitemaps, and configure permanent 301 redirects wherever legacy paths are consolidated.',
    category: 'SEO',
    sort_order: 3,
  },
  {
    id: 'faq_4',
    question: 'How are our website and social media credentials kept secure?',
    answer: 'Client credentials stored in the Credentials Vault are encrypted at rest using AES-256-GCM encryption, restricted strictly to authorized personnel, and every reveal is audit-logged.',
    category: 'Security',
    sort_order: 4,
  },
];

export const SEED_CORE_SEO = [
  {
    route_path: '/',
    meta_title: 'Digital Marketing Agency in Islamabad Pakistan | Adgo Digital',
    meta_description: 'Adgo Digital is a leading Digital Marketing Agency Islamabad offering social media marketing, google ads & digital marketing services across Pakistan.',
    focus_keyword: 'Digital Marketing Agency in Islamabad Pakistan',
    schema_type: 'Organization',
  },
  {
    route_path: '/about-us',
    meta_title: 'Digital Marketing Agency Pakistan | About Us | Adgo Digital',
    meta_description: 'Learn about AdGo Digital, a leading digital marketing agency in Pakistan offering SEO, web design, PPC, social media & online marketing services.',
    focus_keyword: 'About Adgo Digital',
    schema_type: 'AboutPage',
  },
  {
    route_path: '/services',
    meta_title: 'Digital Marketing Services in Islamabad Pakistan | Adgo Digital',
    meta_description: 'Grow your business with AdGo Digital digital marketing services in islamabad Pakistan, including SEO, PPC, social media, web design & online marketing.',
    focus_keyword: 'Digital Marketing Services Islamabad',
    schema_type: 'CollectionPage',
  },
  {
    route_path: '/voice-agent',
    meta_title: 'AI Voice Agent & Call Automation | Adgo Digital',
    meta_description: 'Deploy 24/7 AI voice agents for automated customer support, lead qualification, and appointment booking with Adgo Digital.',
    focus_keyword: 'AI Voice Agent',
    schema_type: 'Service',
  },
  {
    route_path: '/portfolio',
    meta_title: 'Digital Marketing Portfolio Pakistan | Adgo Digital',
    meta_description: 'Explore AdGo digital portfolio of SEO, web design, digital marketing, social media projects. See how we help Pakistani and global businesses grow online.',
    focus_keyword: 'Digital Marketing Portfolio',
    schema_type: 'CollectionPage',
  },
  {
    route_path: '/team',
    meta_title: 'Leadership & Specialist Team | Adgo Digital',
    meta_description: 'Meet the SEO strategists, performance marketers, designers, and full-stack engineers behind Adgo Digital.',
    focus_keyword: 'Adgo Digital Team',
    schema_type: 'AboutPage',
  },
  {
    route_path: '/pricing',
    meta_title: 'Agency Packages & Transparent Pricing | Adgo Digital',
    meta_description: 'Explore flexible monthly digital marketing, SEO, web development, and AI automation packages from Adgo Digital.',
    focus_keyword: 'Digital Marketing Packages Pakistan',
    schema_type: 'OfferCatalog',
  },
  {
    route_path: '/blog',
    meta_title: 'Digital Marketing Blogs Pakistan | Tips & Trends | Adgo Digital',
    meta_description: 'Get the latest digital marketing tips, strategies, PPC guides, social media trends & web design insights to grow your business online in Pakistan.',
    focus_keyword: 'Digital Marketing Blog',
    schema_type: 'Blog',
  },
  {
    route_path: '/contact',
    meta_title: 'ADGO Digital Marketing Agency | Contact Us',
    meta_description: 'Contact AdGo Digital for expert digital marketing, SEO, web design, PPC, and social media services. Let’s grow your business online today.',
    focus_keyword: 'Contact Adgo Digital',
    schema_type: 'ContactPage',
  },
  {
    route_path: '/privacy-policy',
    meta_title: 'Privacy Policy | Adgo Digital',
    meta_description: 'How Adgo Digital collects, encrypts, and protects client business data, credentials, and personal information.',
    focus_keyword: 'Privacy Policy',
    schema_type: 'WebPage',
  },
  {
    route_path: '/terms-and-conditions',
    meta_title: 'Terms and Conditions | Adgo Digital',
    meta_description: 'Service terms, payment schedules, revision policy, and electronic contract agreements for Adgo Digital clients.',
    focus_keyword: 'Terms and Conditions',
    schema_type: 'WebPage',
  },
];

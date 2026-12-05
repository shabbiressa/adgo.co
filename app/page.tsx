import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import type {Metadata} from 'next';
import {
  ArrowRight,
  Check,
  FileCheck2,
  Globe,
  Layers,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import {SiteHeader} from '@/components/public/SiteHeader';
import {SiteFooter} from '@/components/public/SiteFooter';
import {LeadForm} from '@/components/public/LeadForm';
import {FaqAccordion} from '@/components/public/FaqAccordion';
import {PortfolioFilterGrid, type PortfolioItem} from '@/components/public/PortfolioFilterGrid';
import {HeroShowcase, HoverLiftCard, Reveal} from '@/components/motion/MotionPrimitives';
import {dbQuery} from '@/lib/db';
import {getSiteConfig} from '@/lib/workflows';
import strategyDeskImg from '@/public/images/strategy-desk.jpg';
import studioAcousticImg from '@/public/images/studio-acoustic.jpg';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Digital Marketing Agency in Islamabad Pakistan | Adgo Digital',
  description:
    'Adgo Digital is a leading Digital Marketing Agency Islamabad offering social media marketing, google ads & digital marketing services across Pakistan.',
  alternates: {canonical: '/'},
};

export default async function HomePage() {
  const [config, packages, services, portfolio, team, faqs, testimonials] = await Promise.all([
    getSiteConfig(),
    dbQuery<{
      id: string;
      slug: string;
      name: string;
      tagline: string;
      monthly_price: number;
      currency: string;
      billing_frequency: string;
      deposit_percent: number;
      second_payment_days: number;
      deliverables_json: string;
      is_featured: number;
    }>('SELECT * FROM packages WHERE is_published = 1 ORDER BY sort_order ASC'),
    dbQuery<{id: string; slug: string; title: string; short_description: string}>(
      'SELECT id, slug, title, short_description FROM service_pages WHERE parent_slug IS NULL AND is_published = 1 ORDER BY sort_order ASC LIMIT 8'
    ),
    dbQuery<PortfolioItem>(
      'SELECT * FROM portfolio_projects WHERE is_published = 1 AND is_featured = 1 ORDER BY sort_order ASC'
    ),
    dbQuery<{id: string; name: string; role_title: string; department: string; bio: string}>(
      'SELECT * FROM team_members WHERE is_published = 1 ORDER BY sort_order ASC'
    ),
    dbQuery<{id: string; question: string; answer: string; category: string}>(
      'SELECT * FROM faqs WHERE is_published = 1 ORDER BY sort_order ASC'
    ),
    dbQuery<{
      id: string;
      author_name: string;
      author_role: string;
      company_name: string;
      quote: string;
      outcome: string;
    }>('SELECT * FROM testimonials WHERE is_published = 1 AND is_verified = 1'),
  ]);

  const verifiedMetrics = Array.isArray(config.verifiedMetrics)
    ? (config.verifiedMetrics as Array<{label: string; value: string; context: string}>)
    : [];

  const orgSchema = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'ADGO Digital',
    url: 'https://www.adgodigital.co',
    email: String(config.email || 'support@adgodigital.co'),
    telephone: String(config.phone || '+92 333 6660781'),
    address: {
      '@type': 'PostalAddress',
      streetAddress: 'Trade Center, Gulberg Greens Block B',
      addressLocality: 'Islamabad',
      addressCountry: 'PK',
    },
  };

  const industries = [
    'Clinics & Healthcare',
    'Restaurants & Hospitality',
    'Salons & Wellness',
    'Real Estate & Developers',
    'E-Commerce & Retail',
    'SaaS & Startups',
    'Local Service Businesses',
    'International Enterprises',
  ];

  const processSteps = [
    {
      num: '01',
      title: 'Select Package & Onboard',
      desc: 'Choose a growth or build package, complete your business profile, and sign your automated PDF Service Agreement.',
    },
    {
      num: '02',
      title: 'Milestone Kickoff & Vault Setup',
      desc: 'Submit your advance installment, verify domain/social access securely in your encrypted Credentials Vault, and meet your Project Manager.',
    },
    {
      num: '03',
      title: 'Sprint Execution & Approvals',
      desc: 'Track live tasks across SEO, Paid Ads, Social, and Web Engineering, and approve deliverables directly inside your Client Portal.',
    },
    {
      num: '04',
      title: 'Transparent Reporting & Scale',
      desc: 'Review daily work logs, weekly summaries, and downloadable monthly executive reports tied directly to real pipeline outcomes.',
    },
  ];

  return (
    <div className="min-h-screen bg-white text-[#161412]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{__html: JSON.stringify(orgSchema)}}
      />
      <SiteHeader />

      <main>
        {/* 1. Hero Section */}
        <section className="relative overflow-hidden bg-[#161412] text-white">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(180,132,83,0.22),transparent_58%)]"
          />
          <div className="relative mx-auto max-w-7xl px-6 py-20 lg:py-28">
            <div className="grid grid-cols-1 items-stretch gap-12 lg:grid-cols-12">
              <div className="lg:col-span-7 flex flex-col justify-center">
                <p className="text-sm font-medium tracking-wide text-[#D4AC7D]">
                  Islamabad · United Kingdom · United States · Europe
                </p>
                <h1 className="mt-4 text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-[3.5rem] lg:leading-[1.08]">
                  {String(
                    config.heroHeadline ||
                      'Digital Growth Systems Engineered for Measurable Revenue'
                  )}
                </h1>
                <p className="mt-6 max-w-2xl text-base leading-relaxed text-[#D8CEC0] sm:text-lg">
                  {String(
                    config.heroSubheading ||
                      'ADGO Digital unites technical SEO, performance advertising, custom web development, and AI voice automation inside one transparent client platform.'
                  )}
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-4">
                  <Link
                    href="/onboarding"
                    className="inline-flex items-center gap-2 rounded-lg bg-[#B48453] px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-[#B48453]/25 hover:bg-[#9A6F42] active:scale-[0.98] transition-all whitespace-nowrap"
                  >
                    {String(config.primaryCtaText || 'Get Started')}
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href="/services"
                    className="inline-flex items-center gap-2 rounded-lg border border-[#3E372E] px-6 py-3.5 text-sm font-medium text-[#EAE2D6] hover:bg-[#231F1B] hover:border-[#B48453]/70 transition-colors whitespace-nowrap"
                  >
                    {String(config.secondaryCtaText || 'Explore Services')}
                  </Link>
                </div>

                <div className="mt-10 grid grid-cols-1 gap-4 border-t border-[#2E2922] pt-6 sm:grid-cols-3 text-xs text-[#D8CEC0]">
                  <div className="flex items-center gap-2.5">
                    <FileCheck2 className="h-4 w-4 text-[#D4AC7D] shrink-0" />
                    <span>Automated PDF Contracts & Invoices</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <Lock className="h-4 w-4 text-[#D4AC7D] shrink-0" />
                    <span>AES-256 Encrypted Client Vault</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <ShieldCheck className="h-4 w-4 text-[#D4AC7D] shrink-0" />
                    <span>Daily, Weekly & Monthly Client Reports</span>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-5 flex items-center">
                <HeroShowcase />
              </div>
            </div>
          </div>
        </section>

        {/* Verified Results Section (Only shown when Admin verifies real metrics) */}
        {Boolean(config.showVerifiedMetrics) && verifiedMetrics.length > 0 && (
          <section className="border-b border-[#E6DDD0] bg-[#FAF7F2] py-12">
            <div className="mx-auto max-w-7xl px-6">
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
                {verifiedMetrics.map((m, i) => (
                  <HoverLiftCard key={i} className="rounded-xl border border-[#E6DDD0] bg-white p-6">
                    <div className="font-mono text-2xl font-bold text-[#161412] tabular-nums">
                      {m.value}
                    </div>
                    <div className="mt-1 text-sm font-medium text-[#161412]">{m.label}</div>
                    <div className="mt-1 text-xs text-[#6E675F]">{m.context}</div>
                  </HoverLiftCard>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* 2. Services Bento Overview */}
        <section className="py-24 bg-white">
          <div className="mx-auto max-w-7xl px-6">
            <Reveal>
              <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
                <div className="max-w-2xl">
                  <h2 className="text-3xl font-bold tracking-tight text-[#161412] sm:text-4xl">
                    Full-Stack Digital Capabilities Under One Roof
                  </h2>
                  <p className="mt-3 text-base text-[#4A453F]">
                    Every service connects directly into your ADGO Client Dashboard with live task tracking, deliverable approvals, and transparent reporting.
                  </p>
                </div>
                <Link
                  href="/services"
                  className="inline-flex items-center gap-2 text-sm font-semibold text-[#9A6F42] hover:text-[#161412] whitespace-nowrap shrink-0 transition-colors"
                >
                  Explore All Services
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </Reveal>

            <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
              {services.map((srv, idx) => (
                <Reveal
                  key={srv.id}
                  delay={idx * 0.04}
                  className={idx === 0 || idx === 5 ? 'lg:col-span-2' : ''}
                >
                  <HoverLiftCard className="h-full">
                    <Link
                      href={`/services/${srv.slug}`}
                      className={`group flex h-full flex-col justify-between rounded-xl border border-[#E6DDD0] p-6 hover:border-[#B48453] hover:shadow-md hover:shadow-[#B48453]/10 transition-all ${
                        idx === 0 || idx === 5 ? 'bg-[#FAF7F2]' : 'bg-white'
                      }`}
                    >
                      <div>
                        <div className="text-xs font-mono text-[#9A6F42] tabular-nums">
                          {String(idx + 1).padStart(2, '0')}
                        </div>
                        <h3 className="mt-3 text-lg font-semibold text-[#161412] group-hover:text-[#9A6F42] transition-colors">
                          {srv.title}
                        </h3>
                        <p className="mt-2 text-sm leading-relaxed text-[#4A453F]">
                          {srv.short_description}
                        </p>
                      </div>
                      <div className="mt-6 inline-flex items-center gap-1.5 text-xs font-semibold text-[#9A6F42]">
                        View Scope & Deliverables
                        <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                      </div>
                    </Link>
                  </HoverLiftCard>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* 3. Editorial Agency Craft + Process */}
        <section className="border-y border-[#E6DDD0] bg-[#FAF7F2] py-24">
          <div className="mx-auto max-w-7xl px-6 space-y-16">
            <Reveal>
              <div className="grid grid-cols-1 items-stretch gap-12 lg:grid-cols-12">
                <div className="lg:col-span-5 flex flex-col justify-center">
                  <h2 className="text-3xl font-bold tracking-tight text-[#161412]">
                    Built Like SaaS. Executed by Senior Specialists.
                  </h2>
                  <p className="mt-4 text-base leading-relaxed text-[#4A453F]">
                    Traditional agencies send vague monthly PDFs and hide behind opaque retainers. ADGO Digital gives every client an individual workspace with signed agreements, milestone billing, encrypted credentials, and real-time progress across all 9 service tracks.
                  </p>
                  <div className="mt-8 space-y-4">
                    {[
                      {
                        icon: Globe,
                        title: 'SEO Equity & URL Preservation',
                        desc: 'Every redesign preserves existing Google-indexed slugs, canonicals, and schema markup.',
                      },
                      {
                        icon: Layers,
                        title: 'Centralized Approval Center',
                        desc: 'Review social posts, ad creatives, and landing page designs with structured revision history.',
                      },
                      {
                        icon: ShieldCheck,
                        title: 'Configurable Milestone Billing',
                        desc: 'Clear advance & 14-day installment invoices with verified PDF payment receipts.',
                      },
                    ].map((item, i) => (
                      <div key={i} className="flex items-start gap-3.5">
                        <item.icon className="h-5 w-5 text-[#B48453] shrink-0 mt-0.5" />
                        <div>
                          <div className="text-sm font-semibold text-[#161412]">{item.title}</div>
                          <div className="text-sm text-[#4A453F]">{item.desc}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="lg:col-span-7">
                  <div className="relative h-full min-h-[340px] overflow-hidden rounded-2xl border border-[#E6DDD0] bg-[#161412]">
                    <Image
                      src={strategyDeskImg}
                      alt="ADGO Digital strategy and engineering workstation"
                      fill
                      referrerPolicy="no-referrer"
                      className="object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#161412]/90 via-[#161412]/25 to-transparent" />
                    <div className="absolute bottom-6 left-6 right-6 text-white">
                      <div className="text-xs font-medium text-[#D4AC7D]">
                        Islamabad Operations Hub · Global Delivery
                      </div>
                      <div className="mt-1 text-lg font-semibold">
                        One Unified Client Portal for Strategy, Creative, Code & Billing
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </Reveal>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {processSteps.map((step, i) => (
                <Reveal key={step.num} delay={i * 0.06}>
                  <HoverLiftCard className="h-full rounded-xl border border-[#E6DDD0] bg-white p-6">
                    <div className="font-mono text-sm font-semibold text-[#B48453] tabular-nums">
                      {step.num}
                    </div>
                    <h3 className="mt-2 text-lg font-semibold text-[#161412]">{step.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#4A453F]">{step.desc}</p>
                  </HoverLiftCard>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* 4. AI Voice Automation Spotlight */}
        <section className="py-24 bg-white">
          <div className="mx-auto max-w-7xl px-6">
            <Reveal>
              <div className="grid grid-cols-1 items-stretch overflow-hidden rounded-2xl border border-[#332E27] bg-[#161412] text-white lg:grid-cols-12">
                <div className="relative min-h-[280px] lg:col-span-6">
                  <Image
                    src={studioAcousticImg}
                    alt="ADGO Digital AI voice engineering studio desk"
                    fill
                    referrerPolicy="no-referrer"
                    className="object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent via-[#161412]/25 to-[#161412]/95 hidden lg:block" />
                </div>
                <div className="flex flex-col justify-center p-8 sm:p-12 lg:col-span-6">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#D4AC7D]">
                    24/7 Conversational Systems
                  </p>
                  <h2 className="mt-3 text-3xl font-bold tracking-tight text-white">
                    AI Voice Agents for Booking & Lead Qualification
                  </h2>
                  <p className="mt-4 text-sm leading-relaxed text-[#D8CEC0]">
                    Eliminate missed inbound phone calls for clinics, restaurants, real estate desks, and international service operations with instant voice qualification and automated calendar scheduling.
                  </p>
                  <div className="mt-7 flex flex-wrap gap-3">
                    <Link
                      href="/voice-agent"
                      className="inline-flex items-center gap-2 rounded-lg bg-[#B48453] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#9A6F42] transition-colors"
                    >
                      Explore Voice Agents
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                    <Link
                      href="/onboarding?package=enterprise-scale"
                      className="inline-flex items-center rounded-lg border border-[#3E372E] px-5 py-2.5 text-sm font-medium text-[#EAE2D6] hover:bg-[#231F1B] transition-colors"
                    >
                      Request Custom Build
                    </Link>
                  </div>
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        {/* 5. Featured Portfolio & Case Studies */}
        <section className="border-t border-[#E6DDD0] py-24 bg-white">
          <div className="mx-auto max-w-7xl px-6">
            <Reveal>
              <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end mb-10">
                <div>
                  <h2 className="text-3xl font-bold tracking-tight text-[#161412]">
                    Featured Architecture & Case Studies
                  </h2>
                  <p className="mt-2 text-base text-[#4A453F]">
                    Before-and-after system transformations across healthcare, e-commerce, and real estate.
                  </p>
                </div>
                <Link
                  href="/portfolio"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#9A6F42] hover:text-[#161412] whitespace-nowrap shrink-0 transition-colors"
                >
                  Full Portfolio
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </Reveal>
            <PortfolioFilterGrid projects={portfolio} />
          </div>
        </section>

        {/* 6. Pricing & Packages */}
        <section className="border-y border-[#332E27] bg-[#161412] py-24 text-white">
          <div className="mx-auto max-w-7xl px-6">
            <Reveal>
              <div className="max-w-2xl">
                <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
                  Transparent Growth Packages
                </h2>
                <p className="mt-3 text-base text-[#D8CEC0]">
                  Purchase directly online. Onboarding generates your signed Service Agreement, initial invoice schedule, and private Client Dashboard automatically.
                </p>
              </div>
            </Reveal>

            <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
              {packages.map((pkg, idx) => {
                const deliverables: string[] = JSON.parse(pkg.deliverables_json || '[]');
                return (
                  <Reveal key={pkg.id} delay={idx * 0.06}>
                    <HoverLiftCard
                      className={`flex h-full flex-col justify-between rounded-2xl border p-6 transition-colors ${
                        pkg.is_featured
                          ? 'border-[#C59B6D] bg-[#211E1A] shadow-xl shadow-black/50'
                          : 'border-[#332E27] bg-[#1B1815] hover:border-[#52493D]'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 text-xs text-[#A39A8E]">
                          <span className="capitalize">{pkg.billing_frequency.replace('_', ' ')}</span>
                          {pkg.is_featured === 1 && (
                            <span className="font-semibold text-[#D4AC7D]">Recommended</span>
                          )}
                        </div>
                        <h3 className="mt-2 text-xl font-semibold text-white">{pkg.name}</h3>
                        <p className="mt-2 text-xs leading-relaxed text-[#B8AFA3]">{pkg.tagline}</p>

                        <div className="mt-5 border-y border-[#332E27] py-4">
                          <div className="font-mono text-2xl font-bold text-white tabular-nums">
                            {pkg.currency} {Number(pkg.monthly_price).toLocaleString()}
                          </div>
                          <div className="mt-1 text-xs text-[#B8AFA3]">
                            {pkg.deposit_percent}% advance · {100 - pkg.deposit_percent}% due in {pkg.second_payment_days} days
                          </div>
                        </div>

                        <ul className="mt-5 space-y-2.5 text-xs text-[#EAE2D6]">
                          {deliverables.slice(0, 5).map((item, i) => (
                            <li key={i} className="flex items-start gap-2">
                              <Check className="h-4 w-4 text-[#D4AC7D] shrink-0 mt-0.5" />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <Link
                        href={`/onboarding?package=${pkg.slug}`}
                        className={`mt-7 inline-flex w-full items-center justify-center rounded-lg px-4 py-2.5 text-sm font-semibold transition-all active:scale-[0.98] ${
                          pkg.is_featured
                            ? 'bg-[#B48453] text-white hover:bg-[#9A6F42]'
                            : 'border border-[#473E34] text-white hover:bg-[#2A251F] hover:border-[#B48453]'
                        }`}
                      >
                        Buy Now & Onboard
                      </Link>
                    </HoverLiftCard>
                  </Reveal>
                );
              })}
            </div>
          </div>
        </section>

        {/* 7. Industries & Team Introduction */}
        <section className="py-20 bg-white">
          <div className="mx-auto max-w-7xl px-6 space-y-20">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-[#161412]">
                Industries We Serve Across Local & Global Markets
              </h2>
              <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {industries.map((ind) => (
                  <div
                    key={ind}
                    className="rounded-lg border border-[#E6DDD0] bg-[#FAF7F2] px-4 py-3 text-sm font-medium text-[#2A251F]"
                  >
                    {ind}
                  </div>
                ))}
              </div>
            </div>

            {testimonials.length > 0 && (
              <div>
                <h2 className="text-2xl font-bold tracking-tight text-[#161412] mb-6">
                  Verified Client Feedback
                </h2>
                <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                  {testimonials.map((t) => (
                    <blockquote
                      key={t.id}
                      className="rounded-xl border border-[#E6DDD0] bg-white p-6"
                    >
                      <p className="text-sm leading-relaxed text-[#3B3630]">&ldquo;{t.quote}&rdquo;</p>
                      <footer className="mt-4 border-t border-[#F0EAE0] pt-3 text-xs text-[#6E675F]">
                        <div className="font-semibold text-[#161412]">{t.author_name}</div>
                        <div>
                          {t.author_role} · {t.company_name}
                        </div>
                        {t.outcome && <div className="mt-1 text-[#9A6F42] font-medium">{t.outcome}</div>}
                      </footer>
                    </blockquote>
                  ))}
                </div>
              </div>
            )}

            <div>
              <div className="flex items-end justify-between gap-4 mb-6">
                <div>
                  <h2 className="text-2xl font-bold tracking-tight text-[#161412]">
                    Dedicated Specialist Leadership
                  </h2>
                  <p className="mt-1 text-sm text-[#4A453F]">
                    Managed directly from our Islamabad operations hub for clients worldwide.
                  </p>
                </div>
                <Link href="/team" className="text-sm font-semibold text-[#9A6F42] hover:text-[#161412] whitespace-nowrap shrink-0 transition-colors">
                  Meet Full Team
                </Link>
              </div>
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
                {team.map((member) => (
                  <div key={member.id} className="rounded-xl border border-[#E6DDD0] bg-white p-6 hover:border-[#B48453] transition-colors">
                    <div className="text-xs font-medium text-[#9A6F42]">{member.department}</div>
                    <h3 className="mt-1 text-base font-semibold text-[#161412]">{member.name}</h3>
                    <div className="text-xs text-[#6E675F]">{member.role_title}</div>
                    <p className="mt-3 text-xs leading-relaxed text-[#4A453F]">{member.bio}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 8. FAQ & Lead Generation */}
        <section className="border-t border-[#E6DDD0] bg-[#FAF7F2] py-20">
          <div className="mx-auto max-w-7xl px-6">
            <div className="grid grid-cols-1 gap-16 lg:grid-cols-12">
              <div className="lg:col-span-6">
                <h2 className="text-3xl font-bold tracking-tight text-[#161412] mb-6">
                  Frequently Asked Questions
                </h2>
                <FaqAccordion items={faqs} />
              </div>
              <div className="lg:col-span-6">
                <div className="rounded-2xl border border-[#E6DDD0] bg-white p-8 shadow-sm">
                  <h2 className="text-2xl font-bold tracking-tight text-[#161412]">
                    Request a Growth Audit or Custom Proposal
                  </h2>
                  <p className="mt-2 text-sm text-[#4A453F] mb-6">
                    Tell us what you are building or scaling. Inquiries route directly into our agency CRM for same-day review.
                  </p>
                  <LeadForm source="homepage_form" />
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}

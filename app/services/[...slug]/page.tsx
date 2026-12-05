import React from 'react';
import Link from 'next/link';
import {notFound} from 'next/navigation';
import type {Metadata} from 'next';
import {ArrowRight, CheckCircle2, Layers} from 'lucide-react';
import {SiteHeader} from '@/components/public/SiteHeader';
import {SiteFooter} from '@/components/public/SiteFooter';
import {FaqAccordion} from '@/components/public/FaqAccordion';
import {LeadForm} from '@/components/public/LeadForm';
import {dbGet, dbQuery} from '@/lib/db';

export const dynamic = 'force-dynamic';

interface ServiceRow {
  id: string;
  slug: string;
  parent_slug: string | null;
  title: string;
  short_description: string;
  overview: string;
  problems_json: string;
  benefits_json: string;
  features_json: string;
  process_json: string;
  deliverables_json: string;
  faqs_json: string;
  meta_title: string;
  meta_description: string;
  canonical_url: string;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{slug: string[]}>;
}): Promise<Metadata> {
  const {slug} = await params;
  const fullSlug = slug.join('/');
  const service = await dbGet<ServiceRow>(
    'SELECT title, meta_title, meta_description FROM service_pages WHERE slug = ? AND is_published = 1',
    [fullSlug]
  );
  if (!service) return {title: 'Service Not Found'};
  return {
    title: service.meta_title || service.title,
    description: service.meta_description,
    alternates: {canonical: `/services/${fullSlug}`},
  };
}

export default async function ServiceDetailPage({
  params,
}: {
  params: Promise<{slug: string[]}>;
}) {
  const {slug} = await params;
  const fullSlug = slug.join('/');

  const service = await dbGet<ServiceRow>(
    'SELECT * FROM service_pages WHERE slug = ? AND is_published = 1',
    [fullSlug]
  );
  if (!service) {
    notFound();
  }

  const related = await dbQuery<{slug: string; title: string; short_description: string}>(
    'SELECT slug, title, short_description FROM service_pages WHERE slug != ? AND is_published = 1 AND (parent_slug = ? OR parent_slug IS NULL) ORDER BY sort_order ASC LIMIT 4',
    [fullSlug, service.parent_slug || service.slug]
  );

  const problems: string[] = JSON.parse(service.problems_json || '[]');
  const benefits: string[] = JSON.parse(service.benefits_json || '[]');
  const features: string[] = JSON.parse(service.features_json || '[]');
  const process: Array<{step: string; detail: string}> = JSON.parse(service.process_json || '[]');
  const deliverables: string[] = JSON.parse(service.deliverables_json || '[]');
  const faqs: Array<{q: string; a: string}> = JSON.parse(service.faqs_json || '[]');

  const serviceSchema = {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: service.title,
    description: service.short_description,
    provider: {
      '@type': 'Organization',
      name: 'ADGO Digital',
      url: 'https://www.adgodigital.co',
    },
  };

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Services',
        item: 'https://www.adgodigital.co/services',
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: service.title,
        item: `https://www.adgodigital.co/services/${service.slug}`,
      },
    ],
  };

  return (
    <div className="min-h-screen bg-white text-[#161412]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{__html: JSON.stringify([serviceSchema, breadcrumbSchema])}}
      />
      <SiteHeader />

      <main>
        <section className="relative overflow-hidden bg-[#161412] py-20 text-white">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(180,132,83,0.18),transparent_60%)]"
          />
          <div className="relative mx-auto max-w-6xl px-6">
            <nav className="flex items-center gap-2 text-xs text-[#A39A8E]">
              <Link href="/services" className="hover:text-[#D4AC7D]">Services</Link>
              <span>/</span>
              {service.parent_slug && (
                <>
                  <Link href={`/services/${service.parent_slug}`} className="hover:text-[#D4AC7D] capitalize">
                    {service.parent_slug.replace(/-/g, ' ')}
                  </Link>
                  <span>/</span>
                </>
              )}
              <span className="text-[#EAE2D6]">{service.title}</span>
            </nav>

            <h1 className="mt-4 text-4xl font-bold tracking-tight sm:text-5xl max-w-3xl">
              {service.title}
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#D8CEC0]">
              {service.short_description}
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <Link
                href="/onboarding"
                className="inline-flex items-center gap-2 rounded-lg bg-[#B48453] px-6 py-3 text-sm font-semibold text-white hover:bg-[#9A6F42] transition-colors"
              >
                Start With This Service
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/pricing"
                className="inline-flex items-center rounded-lg border border-[#3E372E] px-6 py-3 text-sm font-medium text-[#EAE2D6] hover:bg-[#231F1B] transition-colors"
              >
                Compare Packages
              </Link>
            </div>
          </div>
        </section>

        <section className="py-16">
          <div className="mx-auto max-w-6xl px-6 space-y-16">
            <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
              <div className="lg:col-span-7 space-y-8">
                <div>
                  <h2 className="text-2xl font-bold text-[#161412]">Service Overview</h2>
                  <p className="mt-3 text-base leading-relaxed text-[#4A453F]">{service.overview}</p>
                </div>

                <div>
                  <h2 className="text-xl font-bold text-[#161412]">Problems We Solve</h2>
                  <ul className="mt-4 space-y-3">
                    {problems.map((prob, i) => (
                      <li key={i} className="rounded-lg border border-[#E6DDD0] bg-[#FAF7F2] px-4 py-3 text-sm text-[#3B3630]">
                        {prob}
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h2 className="text-xl font-bold text-[#161412]">Included Features & Benefits</h2>
                  <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {[...benefits, ...features].map((item, i) => (
                      <div key={i} className="flex items-start gap-2.5 text-sm text-[#3B3630]">
                        <CheckCircle2 className="h-4 w-4 text-[#B48453] shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="lg:col-span-5 space-y-6">
                <div className="rounded-xl border border-[#E6DDD0] bg-[#FAF7F2] p-6">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[#161412]">
                    <Layers className="h-4 w-4 text-[#B48453]" />
                    <span>Concrete Deliverables</span>
                  </div>
                  <ul className="mt-4 space-y-2.5 text-sm text-[#3B3630]">
                    {deliverables.map((d, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="font-mono text-xs text-[#9A6F42] mt-0.5">
                          {String(i + 1).padStart(2, '0')}
                        </span>
                        <span>{d}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-xl border border-[#E6DDD0] bg-white p-6">
                  <h3 className="text-base font-semibold text-[#161412] mb-4">
                    Request {service.title} Proposal
                  </h3>
                  <LeadForm defaultService={service.title} source={`service_${service.slug}`} />
                </div>
              </div>
            </div>

            {process.length > 0 && (
              <div className="border-t border-[#E6DDD0] pt-12">
                <h2 className="text-2xl font-bold text-[#161412] mb-6">Our Delivery Process</h2>
                <div className="grid grid-cols-1 gap-5 md:grid-cols-4">
                  {process.map((step, i) => (
                    <div key={i} className="rounded-xl border border-[#E6DDD0] p-5">
                      <div className="text-sm font-semibold text-[#9A6F42]">{step.step}</div>
                      <p className="mt-2 text-sm text-[#4A453F]">{step.detail}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {faqs.length > 0 && (
              <div className="border-t border-[#E6DDD0] pt-12">
                <h2 className="text-2xl font-bold text-[#161412] mb-6">Service FAQs</h2>
                <FaqAccordion items={faqs.map((f) => ({question: f.q, answer: f.a}))} />
              </div>
            )}

            {related.length > 0 && (
              <div className="border-t border-[#E6DDD0] pt-12">
                <h2 className="text-xl font-bold text-[#161412] mb-6">Related Services</h2>
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                  {related.map((rel) => (
                    <Link
                      key={rel.slug}
                      href={`/services/${rel.slug}`}
                      className="rounded-xl border border-[#E6DDD0] p-5 hover:border-[#B48453] transition-colors"
                    >
                      <div className="text-sm font-semibold text-[#161412]">{rel.title}</div>
                      <p className="mt-1.5 text-xs text-[#4A453F]">{rel.short_description}</p>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}

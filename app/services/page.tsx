import React from 'react';
import Link from 'next/link';
import type {Metadata} from 'next';
import {ArrowRight} from 'lucide-react';
import {SiteHeader} from '@/components/public/SiteHeader';
import {SiteFooter} from '@/components/public/SiteFooter';
import {dbQuery} from '@/lib/db';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Digital Marketing Services in Islamabad Pakistan',
  description:
    'Grow your business with AdGo Digital digital marketing services in islamabad Pakistan, including SEO, PPC, social media, web design & online marketing.',
  alternates: {canonical: '/services'},
};

export default async function ServicesIndexPage() {
  const allServices = await dbQuery<{
    id: string;
    slug: string;
    parent_slug: string | null;
    title: string;
    short_description: string;
  }>('SELECT id, slug, parent_slug, title, short_description FROM service_pages WHERE is_published = 1 ORDER BY sort_order ASC');

  const parents = allServices.filter((s) => !s.parent_slug);
  const childrenByParent = new Map<string, typeof allServices>();
  for (const s of allServices) {
    if (s.parent_slug) {
      const list = childrenByParent.get(s.parent_slug) || [];
      list.push(s);
      childrenByParent.set(s.parent_slug, list);
    }
  }

  return (
    <div className="min-h-screen bg-white text-[#161412]">
      <SiteHeader />
      <main>
        <section className="relative overflow-hidden bg-[#161412] py-20 text-white">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(180,132,83,0.18),transparent_60%)]"
          />
          <div className="relative mx-auto max-w-7xl px-6">
            <p className="text-sm font-medium text-[#D4AC7D]">Capabilities Directory</p>
            <h1 className="mt-3 text-4xl font-bold tracking-tight sm:text-5xl max-w-3xl">
              Digital Marketing, Web Engineering & AI Automation Services
            </h1>
            <p className="mt-4 max-w-2xl text-base text-[#D8CEC0]">
              Every service line is managed with milestone transparency, client deliverable approvals, and structured reporting inside your ADGO Digital workspace.
            </p>
          </div>
        </section>

        <section className="py-16">
          <div className="mx-auto max-w-7xl px-6 space-y-12">
            <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
              {parents.map((parent, idx) => {
                const subs = childrenByParent.get(parent.slug) || [];
                return (
                  <div key={parent.id} className="rounded-xl border border-[#E6DDD0] bg-white p-8 flex flex-col justify-between hover:border-[#B48453] transition-colors">
                    <div>
                      <div className="font-mono text-xs text-[#9A6F42] tabular-nums">
                        {String(idx + 1).padStart(2, '0')}
                      </div>
                      <h2 className="mt-2 text-2xl font-bold text-[#161412]">
                        <Link href={`/services/${parent.slug}`} className="hover:text-[#9A6F42] transition-colors">
                          {parent.title}
                        </Link>
                      </h2>
                      <p className="mt-3 text-sm leading-relaxed text-[#4A453F]">
                        {parent.short_description}
                      </p>

                      {subs.length > 0 && (
                        <div className="mt-5 border-t border-[#F0EAE0] pt-4">
                          <div className="text-xs font-semibold text-[#7A7167] mb-2">Specialized Scopes</div>
                          <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                            {subs.map((sub) => (
                              <li key={sub.id}>
                                <Link
                                  href={`/services/${sub.slug}`}
                                  className="text-xs font-medium text-[#3B3630] hover:text-[#9A6F42] hover:underline"
                                >
                                  {sub.title}
                                </Link>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>

                    <div className="mt-6 flex items-center justify-between border-t border-[#F0EAE0] pt-4">
                      <Link
                        href={`/services/${parent.slug}`}
                        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#9A6F42] hover:text-[#161412] transition-colors"
                      >
                        Explore {parent.title}
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                      <Link
                        href="/onboarding"
                        className="text-xs font-medium text-[#6E675F] hover:text-[#161412]"
                      >
                        Buy Package
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}

import React from 'react';
import type {Metadata} from 'next';
import {SiteHeader} from '@/components/public/SiteHeader';
import {SiteFooter} from '@/components/public/SiteFooter';
import {PortfolioFilterGrid, type PortfolioItem} from '@/components/public/PortfolioFilterGrid';
import {dbQuery} from '@/lib/db';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Digital Marketing Portfolio Pakistan',
  description:
    'Explore AdGo digital portfolio of SEO, web design, digital marketing, social media projects. See how we help Pakistani and global businesses grow online.',
  alternates: {canonical: '/portfolio'},
};

export default async function PortfolioPage() {
  const projects = await dbQuery<PortfolioItem>(
    'SELECT * FROM portfolio_projects WHERE is_published = 1 ORDER BY sort_order ASC'
  );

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
            <p className="text-sm font-medium text-[#D4AC7D]">Selected Case Studies</p>
            <h1 className="mt-3 text-4xl font-bold tracking-tight sm:text-5xl">
              Portfolio & System Transformations
            </h1>
            <p className="mt-4 max-w-2xl text-base text-[#D8CEC0]">
              Real web architecture, local SEO, e-commerce, and lead funnel engagements delivered for healthcare, retail, and real estate brands.
            </p>
          </div>
        </section>

        <section className="py-16">
          <div className="mx-auto max-w-7xl px-6">
            <PortfolioFilterGrid projects={projects} />
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}

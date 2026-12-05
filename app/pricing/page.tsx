import React from 'react';
import Link from 'next/link';
import type {Metadata} from 'next';
import {Check, MessageCircle} from 'lucide-react';
import {SiteHeader} from '@/components/public/SiteHeader';
import {SiteFooter} from '@/components/public/SiteFooter';
import {dbQuery} from '@/lib/db';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Agency Packages & Transparent Pricing',
  description:
    'Explore flexible monthly digital marketing, SEO, web development, and AI automation packages from Adgo Digital.',
  alternates: {canonical: '/pricing'},
};

export default async function PricingPage() {
  const packages = await dbQuery<{
    id: string;
    slug: string;
    name: string;
    tagline: string;
    monthly_price: number;
    currency: string;
    billing_frequency: string;
    deposit_percent: number;
    second_payment_days: number;
    duration_months: number;
    social_posts_count: number;
    ad_management: number;
    seo_included: number;
    gmb_included: number;
    website_included: number;
    included_ad_spend: string;
    deliverables_json: string;
    terms_summary: string;
    is_featured: number;
  }>('SELECT * FROM packages WHERE is_published = 1 ORDER BY sort_order ASC');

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
            <p className="text-sm font-medium text-[#D4AC7D]">Packages & Billing Structure</p>
            <h1 className="mt-3 text-4xl font-bold tracking-tight sm:text-5xl">
              Clear Monthly Packages & Milestone Schedules
            </h1>
            <p className="mt-4 max-w-2xl text-base text-[#D8CEC0]">
              Start with your configured advance deposit, settle the remaining installment on schedule, and track every invoice and receipt inside your private Client Portal.
            </p>
          </div>
        </section>

        <section className="py-16">
          <div className="mx-auto max-w-7xl px-6">
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
              {packages.map((pkg) => {
                const deliverables: string[] = JSON.parse(pkg.deliverables_json || '[]');
                const depositAmt = Math.round(
                  (Number(pkg.monthly_price) * Number(pkg.deposit_percent)) / 100
                );
                const balanceAmt = Math.max(0, Number(pkg.monthly_price) - depositAmt);
                const waUrl = `https://wa.me/923336660781?text=${encodeURIComponent(
                  `Hello ADGO Digital, I have a question about the ${pkg.name} package (${pkg.currency} ${Number(pkg.monthly_price).toLocaleString()}).`
                )}`;

                return (
                  <div
                    key={pkg.id}
                    className={`flex flex-col justify-between rounded-2xl border p-6 ${
                      pkg.is_featured
                        ? 'border-[#B48453] bg-[#FAF7F2] shadow-md shadow-[#B48453]/10'
                        : 'border-[#E6DDD0] bg-white'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between text-xs text-[#6E675F]">
                        <span className="capitalize">{pkg.billing_frequency.replace('_', ' ')}</span>
                        <span>{pkg.duration_months} mo term</span>
                      </div>
                      <h2 className="mt-2 text-xl font-bold text-[#161412]">{pkg.name}</h2>
                      <p className="mt-1.5 text-xs text-[#4A453F]">{pkg.tagline}</p>

                      <div className="mt-5 border-y border-[#E6DDD0] py-4">
                        <div className="font-mono text-2xl font-bold text-[#161412] tabular-nums">
                          {pkg.currency} {Number(pkg.monthly_price).toLocaleString()}
                        </div>
                        <div className="mt-1.5 text-xs text-[#4A453F] font-mono tabular-nums">
                          {pkg.deposit_percent}% Advance: {pkg.currency} {depositAmt.toLocaleString()}
                          <br />
                          Day {pkg.second_payment_days} Balance: {pkg.currency} {balanceAmt.toLocaleString()}
                        </div>
                      </div>

                      <div className="mt-4 space-y-1.5 text-xs text-[#4A453F] border-b border-[#F0EAE0] pb-4">
                        <div>Social Posts: <strong className="text-[#161412]">{pkg.social_posts_count || 'Custom'}</strong></div>
                        <div>Ad Management: <strong className="text-[#161412]">{pkg.ad_management ? 'Included' : 'Optional'}</strong></div>
                        <div>SEO / GMB: <strong className="text-[#161412]">{pkg.seo_included || pkg.gmb_included ? 'Included' : 'Optional'}</strong></div>
                        <div>Ad Spend: <strong className="text-[#161412]">{pkg.included_ad_spend}</strong></div>
                      </div>

                      <ul className="mt-4 space-y-2 text-xs text-[#3B3630]">
                        {deliverables.map((d, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <Check className="h-4 w-4 text-[#B48453] shrink-0 mt-0.5" />
                            <span>{d}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="mt-6 space-y-2">
                      <Link
                        href={`/onboarding?package=${pkg.slug}`}
                        className="inline-flex w-full items-center justify-center rounded-lg bg-[#B48453] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#9A6F42] transition-colors"
                      >
                        Buy Now
                      </Link>
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#E6DDD0] px-4 py-2 text-xs font-medium text-[#3B3630] hover:bg-[#FAF7F2] transition-colors"
                      >
                        <MessageCircle className="h-3.5 w-3.5 text-emerald-600" />
                        Inquire via WhatsApp
                      </a>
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

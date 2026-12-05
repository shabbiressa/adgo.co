import React from 'react';
import type {Metadata} from 'next';
import {SiteHeader} from '@/components/public/SiteHeader';
import {SiteFooter} from '@/components/public/SiteFooter';
import {getSiteConfig} from '@/lib/workflows';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Terms and Conditions',
  description:
    'Service terms, payment schedules, revision policy, and electronic contract agreements for Adgo Digital clients.',
  alternates: {canonical: '/terms-and-conditions'},
};

export default async function TermsPage() {
  const config = await getSiteConfig();
  const tpl = (config.contractTemplate || {}) as Record<string, string>;

  return (
    <div className="min-h-screen bg-white text-[#161412]">
      <SiteHeader />
      <main className="mx-auto max-w-3xl px-6 py-16 space-y-6">
        <h1 className="text-3xl font-bold tracking-tight text-[#161412]">Terms & Conditions</h1>
        <p className="text-xs text-[#7A7167]">ADGO Digital · Trade Center, Gulberg Greens, Islamabad</p>
        <div className="space-y-4 text-sm leading-relaxed text-[#3B3630]">
          <p>{String(config.termsContent || '')}</p>
          <h2 className="pt-4 text-lg font-semibold text-[#161412]">Revision Policy</h2>
          <p>{tpl.revisionPolicy || 'Up to two structured revision rounds per deliverable batch.'}</p>
          <h2 className="pt-4 text-lg font-semibold text-[#161412]">Cancellation & Renewal</h2>
          <p>{tpl.cancellationPolicy || '14 days written notice prior to the next monthly renewal date.'}</p>
          <h2 className="pt-4 text-lg font-semibold text-[#161412]">Confidentiality</h2>
          <p>{tpl.confidentialityClause || 'All proprietary assets and credentials remain strictly confidential.'}</p>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}

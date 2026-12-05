import React from 'react';
import type {Metadata} from 'next';
import {SiteHeader} from '@/components/public/SiteHeader';
import {SiteFooter} from '@/components/public/SiteFooter';
import {getSiteConfig} from '@/lib/workflows';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description:
    'How Adgo Digital collects, encrypts, and protects client business data, credentials, and personal information.',
  alternates: {canonical: '/privacy-policy'},
};

export default async function PrivacyPolicyPage() {
  const config = await getSiteConfig();

  return (
    <div className="min-h-screen bg-white text-[#161412]">
      <SiteHeader />
      <main className="mx-auto max-w-3xl px-6 py-16 space-y-6">
        <h1 className="text-3xl font-bold tracking-tight text-[#161412]">Privacy Policy</h1>
        <p className="text-xs text-[#7A7167]">Effective Date: {new Date().toISOString().slice(0, 10)}</p>
        <div className="space-y-4 text-sm leading-relaxed text-[#3B3630]">
          <p>{String(config.privacyPolicyContent || '')}</p>
          <h2 className="pt-4 text-lg font-semibold text-[#161412]">Credentials & Financial Security</h2>
          <p>
            Sensitive client access credentials stored in the Credentials Vault are encrypted using AES-256-GCM prior to storage and only decrypted upon authorized, audit-logged requests. Payment verification receipts and signed electronic service agreements are retained strictly for billing integrity and contractual compliance.
          </p>
          <h2 className="pt-4 text-lg font-semibold text-[#161412]">Contact for Data Inquiries</h2>
          <p>
            For access, correction, or deletion requests, email{' '}
            <span className="font-medium text-[#9A6F42]">{String(config.email || 'support@adgodigital.co')}</span>.
          </p>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}

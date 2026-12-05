import React from 'react';
import type {Metadata} from 'next';
import {Mail, MapPin, MessageCircle, Phone} from 'lucide-react';
import {SiteHeader} from '@/components/public/SiteHeader';
import {SiteFooter} from '@/components/public/SiteFooter';
import {LeadForm} from '@/components/public/LeadForm';
import {getSiteConfig} from '@/lib/workflows';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'ADGO Digital Marketing Agency | Contact Us',
  description:
    'Contact AdGo Digital for expert digital marketing, SEO, web design, PPC, and social media services. Let’s grow your business online today.',
  alternates: {canonical: '/contact'},
};

export default async function ContactPage() {
  const config = await getSiteConfig();
  const wa = String(config.whatsappNumber || '923336660781');
  const waLink = `https://wa.me/${wa}?text=${encodeURIComponent(
    'Hello ADGO Digital, I would like to book a consultation.'
  )}`;

  return (
    <div className="min-h-screen bg-white text-[#161412]">
      <SiteHeader />
      <main>
        <section className="relative overflow-hidden bg-[#161412] py-20 text-white">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(180,132,83,0.18),transparent_60%)]"
          />
          <div className="relative mx-auto max-w-6xl px-6">
            <p className="text-sm font-medium text-[#D4AC7D]">Contact ADGO Digital</p>
            <h1 className="mt-3 text-4xl font-bold tracking-tight sm:text-5xl">
              Speak With Our Growth & Engineering Team
            </h1>
            <p className="mt-4 max-w-2xl text-base text-[#D8CEC0]">
              Reach out for custom proposals, multi-market SEO migrations, AI voice agents, or enterprise software partnerships.
            </p>
          </div>
        </section>

        <section className="py-16">
          <div className="mx-auto max-w-6xl px-6 grid grid-cols-1 gap-12 lg:grid-cols-12">
            <div className="lg:col-span-5 space-y-6">
              <div className="rounded-xl border border-[#E6DDD0] bg-[#FAF7F2] p-6 space-y-5">
                <h2 className="text-lg font-bold text-[#161412]">Islamabad Headquarters</h2>
                <div className="space-y-4 text-sm text-[#3B3630]">
                  <div className="flex items-start gap-3">
                    <MapPin className="h-5 w-5 text-[#B48453] shrink-0 mt-0.5" />
                    <span>
                      {String(config.address || 'Trade Center, Gulberg Greens Block B, Islamabad, Pakistan')}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Phone className="h-5 w-5 text-[#B48453] shrink-0" />
                    <span>{String(config.phone || '+92 333 6660781')}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Mail className="h-5 w-5 text-[#B48453] shrink-0" />
                    <span>{String(config.email || 'support@adgodigital.co')}</span>
                  </div>
                </div>

                <a
                  href={waLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-700 transition-colors"
                >
                  <MessageCircle className="h-4 w-4" />
                  Chat Directly on WhatsApp
                </a>
              </div>

              <div className="overflow-hidden rounded-xl border border-[#E6DDD0] bg-[#F5EFE6]">
                <iframe
                  title="ADGO Digital Islamabad Office Location"
                  src="https://www.google.com/maps?q=Trade+Center+Gulberg+Greens+Islamabad+Pakistan&output=embed"
                  className="h-64 w-full border-0"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>
            </div>

            <div className="lg:col-span-7 rounded-2xl border border-[#E6DDD0] bg-white p-8">
              <h2 className="text-2xl font-bold text-[#161412] mb-2">Project Requirements Form</h2>
              <p className="text-sm text-[#4A453F] mb-6">
                All submissions enter our Lead CRM and notify our client strategy desk immediately.
              </p>
              <LeadForm source="contact_page" />
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}

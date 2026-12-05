import React from 'react';
import Link from 'next/link';
import type {Metadata} from 'next';
import {ArrowRight} from 'lucide-react';
import {SiteHeader} from '@/components/public/SiteHeader';
import {SiteFooter} from '@/components/public/SiteFooter';
import {dbQuery} from '@/lib/db';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Leadership & Specialist Team',
  description:
    'Meet the SEO strategists, performance marketers, designers, and full-stack engineers behind Adgo Digital.',
  alternates: {canonical: '/team'},
};

export default async function TeamPage() {
  const members = await dbQuery<{
    id: string;
    name: string;
    role_title: string;
    department: string;
    bio: string;
  }>('SELECT * FROM team_members WHERE is_published = 1 ORDER BY sort_order ASC');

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
            <p className="text-sm font-medium text-[#D4AC7D]">Our Specialists</p>
            <h1 className="mt-3 text-4xl font-bold tracking-tight sm:text-5xl">
              Cross-Functional Marketing & Engineering Team
            </h1>
            <p className="mt-4 max-w-2xl text-base text-[#D8CEC0]">
              Every client account is supported by dedicated SEO strategists, media buyers, creative designers, and software engineers.
            </p>
          </div>
        </section>

        <section className="py-16">
          <div className="mx-auto max-w-6xl px-6">
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {members.map((m) => (
                <div key={m.id} className="rounded-xl border border-[#E6DDD0] bg-white p-7 hover:border-[#B48453] transition-colors">
                  <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-[#161412] border border-[#C59B6D]/40 font-mono text-sm font-bold text-[#D4AC7D]">
                    {m.name
                      .split(' ')
                      .map((n) => n[0])
                      .join('')
                      .slice(0, 2)}
                  </div>
                  <div className="mt-4 text-xs font-medium text-[#9A6F42]">{m.department}</div>
                  <h2 className="mt-1 text-xl font-semibold text-[#161412]">{m.name}</h2>
                  <div className="text-sm text-[#6E675F]">{m.role_title}</div>
                  <p className="mt-3 text-sm leading-relaxed text-[#4A453F]">{m.bio}</p>
                </div>
              ))}
            </div>

            <div className="mt-12 rounded-2xl border border-[#E6DDD0] bg-[#FAF7F2] p-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h3 className="text-lg font-bold text-[#161412]">Work directly with our team</h3>
                <p className="text-sm text-[#4A453F]">
                  Start your onboarding to get paired with a dedicated Project Manager.
                </p>
              </div>
              <Link
                href="/onboarding"
                className="inline-flex items-center gap-2 rounded-lg bg-[#B48453] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#9A6F42] transition-colors shrink-0"
              >
                Get Started
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}

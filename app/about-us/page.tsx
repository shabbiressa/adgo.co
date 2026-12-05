import React from 'react';
import Link from 'next/link';
import type {Metadata} from 'next';
import {ArrowRight, Compass, Cpu, ShieldCheck, Target} from 'lucide-react';
import {SiteHeader} from '@/components/public/SiteHeader';
import {SiteFooter} from '@/components/public/SiteFooter';
import {dbQuery} from '@/lib/db';
import {getSiteConfig} from '@/lib/workflows';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Digital Marketing Agency Pakistan | About Us',
  description:
    'Learn about AdGo Digital, a leading digital marketing agency in Pakistan offering SEO, web design, PPC, social media & online marketing services.',
  alternates: {canonical: '/about-us'},
};

export default async function AboutPage() {
  const [config, team] = await Promise.all([
    getSiteConfig(),
    dbQuery<{id: string; name: string; role_title: string; department: string; bio: string}>(
      'SELECT * FROM team_members WHERE is_published = 1 ORDER BY sort_order ASC'
    ),
  ]);

  return (
    <div className="min-h-screen bg-white text-[#161412]">
      <SiteHeader />
      <main>
        <section className="relative overflow-hidden bg-[#161412] py-20 text-white">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(180,132,83,0.18),transparent_60%)]"
          />
          <div className="relative mx-auto max-w-5xl px-6">
            <p className="text-sm font-medium text-[#D4AC7D]">About ADGO Digital</p>
            <h1 className="mt-3 text-4xl font-bold tracking-tight sm:text-5xl">
              Accountable Digital Marketing & Software Engineering
            </h1>
            <p className="mt-6 text-lg leading-relaxed text-[#D8CEC0]">
              {String(
                config.aboutIntro ||
                  'Headquartered in Islamabad and serving clients across Pakistan, the United Kingdom, the United States, and Europe, ADGO Digital combines creative marketing execution with modern full-stack software.'
              )}
            </p>
          </div>
        </section>

        <section className="py-16">
          <div className="mx-auto max-w-5xl px-6 grid grid-cols-1 gap-8 md:grid-cols-2">
            <div className="rounded-xl border border-[#E6DDD0] p-8">
              <Target className="h-6 w-6 text-[#B48453]" />
              <h2 className="mt-4 text-xl font-bold text-[#161412]">Our Mission</h2>
              <p className="mt-2 text-sm leading-relaxed text-[#4A453F]">
                {String(
                  config.aboutMission ||
                    'Replace fragmented agency retainers and guesswork reporting with unified execution, automated transparency, and verifiable business growth.'
                )}
              </p>
            </div>
            <div className="rounded-xl border border-[#E6DDD0] p-8">
              <Compass className="h-6 w-6 text-[#B48453]" />
              <h2 className="mt-4 text-xl font-bold text-[#161412]">Our Vision</h2>
              <p className="mt-2 text-sm leading-relaxed text-[#4A453F]">
                {String(
                  config.aboutVision ||
                    'To be the most trusted digital growth partner for ambitious service businesses, e-commerce brands, and multi-market enterprises.'
                )}
              </p>
            </div>
          </div>
        </section>

        <section className="border-y border-[#E6DDD0] bg-[#FAF7F2] py-16">
          <div className="mx-auto max-w-5xl px-6">
            <h2 className="text-2xl font-bold text-[#161412]">Our Values & Approach</h2>
            <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
              {[
                {
                  icon: ShieldCheck,
                  title: 'Verifiable Honesty',
                  desc: 'We never invent analytics or vanity numbers. Every report inside your portal reflects real executed work and measurable outputs.',
                },
                {
                  icon: Cpu,
                  title: 'Systems Over Guesswork',
                  desc: 'From technical SEO URL preservation to AI voice receptionists, we build durable assets that compound over time.',
                },
                {
                  icon: Target,
                  title: 'Commercial Accountability',
                  desc: 'Every creative campaign, landing page, and ad budget is aligned with qualified leads and customer acquisition.',
                },
              ].map((val, idx) => (
                <div key={idx} className="rounded-xl border border-[#E6DDD0] bg-white p-6">
                  <val.icon className="h-5 w-5 text-[#B48453]" />
                  <h3 className="mt-3 text-base font-semibold text-[#161412]">{val.title}</h3>
                  <p className="mt-2 text-sm text-[#4A453F] leading-relaxed">{val.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="py-16">
          <div className="mx-auto max-w-5xl px-6">
            <div className="flex items-center justify-between mb-8">
              <h2 className="text-2xl font-bold text-[#161412]">Leadership Team</h2>
              <Link href="/team" className="text-sm font-semibold text-[#9A6F42] hover:text-[#161412] transition-colors">
                View Team Directory
              </Link>
            </div>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              {team.map((m) => (
                <div key={m.id} className="rounded-xl border border-[#E6DDD0] p-6 hover:border-[#B48453] transition-colors">
                  <div className="text-xs font-medium text-[#9A6F42]">{m.department}</div>
                  <h3 className="mt-1 text-lg font-semibold text-[#161412]">{m.name}</h3>
                  <div className="text-xs text-[#6E675F]">{m.role_title}</div>
                  <p className="mt-3 text-sm text-[#4A453F]">{m.bio}</p>
                </div>
              ))}
            </div>

            <div className="mt-12 rounded-2xl border border-[#332E27] bg-[#161412] p-8 text-white flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
              <div>
                <h3 className="text-xl font-bold">Ready to launch with ADGO Digital?</h3>
                <p className="mt-1 text-sm text-[#D8CEC0]">
                  Select a package and complete your digital onboarding in minutes.
                </p>
              </div>
              <Link
                href="/onboarding"
                className="inline-flex items-center gap-2 rounded-lg bg-[#B48453] px-5 py-3 text-sm font-semibold text-white hover:bg-[#9A6F42] transition-colors shrink-0"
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

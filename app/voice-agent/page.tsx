import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import type {Metadata} from 'next';
import {ArrowRight, CalendarCheck2, Headphones, PhoneCall, Workflow} from 'lucide-react';
import {SiteHeader} from '@/components/public/SiteHeader';
import {SiteFooter} from '@/components/public/SiteFooter';
import {LeadForm} from '@/components/public/LeadForm';
import {HoverLiftCard, Reveal} from '@/components/motion/MotionPrimitives';
import studioAcousticImg from '@/public/images/studio-acoustic.jpg';

export const metadata: Metadata = {
  title: 'AI Voice Agent & Call Automation',
  description:
    'Deploy 24/7 AI voice agents for automated customer support, lead qualification, and appointment booking with Adgo Digital.',
  alternates: {canonical: '/voice-agent'},
};

export default function VoiceAgentPage() {
  const capabilities = [
    {
      icon: PhoneCall,
      title: '24/7 Inbound Phone Reception',
      desc: 'Answer every customer inquiry in natural conversational speech without wait queues or missed after-hours calls.',
    },
    {
      icon: Headphones,
      title: 'Automated Lead Qualification',
      desc: 'Capture caller intent, budget, location, and urgency, then route structured leads straight to your sales team.',
    },
    {
      icon: CalendarCheck2,
      title: 'Direct Appointment Booking',
      desc: 'Schedule consultations, clinic visits, salon bookings, and property viewings with automated WhatsApp confirmations.',
    },
    {
      icon: Workflow,
      title: 'CRM & Ticket Escalation',
      desc: 'Escalate complex requests directly into your ADGO support desk or WhatsApp Business inbox with full transcripts.',
    },
  ];

  return (
    <div className="min-h-screen bg-white text-[#161412]">
      <SiteHeader />
      <main>
        <section className="relative overflow-hidden bg-[#161412] py-20 text-white">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(180,132,83,0.20),transparent_60%)]"
          />
          <div className="relative mx-auto grid max-w-6xl grid-cols-1 items-center gap-10 px-6 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <p className="text-sm font-medium text-[#D4AC7D]">
                AI Voice Agents & Workflow Automation
              </p>
              <h1 className="mt-3 text-4xl font-bold tracking-tight sm:text-5xl">
                Never Miss Another Inbound Call or Qualified Lead
              </h1>
              <p className="mt-5 max-w-2xl text-base leading-relaxed text-[#D8CEC0]">
                Built for clinics, restaurants, real estate agencies, salons, and international service desks that need instant voice response, qualification, and calendar booking around the clock.
              </p>
              <div className="mt-8 flex flex-wrap gap-4">
                <Link
                  href="/onboarding?package=enterprise-scale"
                  className="inline-flex items-center gap-2 rounded-lg bg-[#B48453] px-6 py-3 text-sm font-semibold text-white hover:bg-[#9A6F42] transition-colors"
                >
                  Deploy AI Voice Agent
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/services/ai-voice-agents-automation"
                  className="inline-flex items-center rounded-lg border border-[#3E372E] px-6 py-3 text-sm font-medium text-[#EAE2D6] hover:bg-[#231F1B] transition-colors"
                >
                  Technical Specifications
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="relative h-72 overflow-hidden rounded-2xl border border-[#3E372E] sm:h-80">
                <Image
                  src={studioAcousticImg}
                  alt="ADGO Digital acoustic AI voice studio setup"
                  fill
                  referrerPolicy="no-referrer"
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#161412]/80 via-transparent to-transparent" />
              </div>
            </div>
          </div>
        </section>

        <section className="py-16">
          <div className="mx-auto grid max-w-6xl grid-cols-1 gap-12 px-6 lg:grid-cols-12">
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:col-span-7">
              {capabilities.map((cap, idx) => (
                <Reveal key={idx} delay={idx * 0.05}>
                  <HoverLiftCard className="h-full rounded-xl border border-[#E6DDD0] bg-white p-6 hover:border-[#B48453] transition-colors">
                    <cap.icon className="h-6 w-6 text-[#B48453]" />
                    <h2 className="mt-4 text-lg font-semibold text-[#161412]">{cap.title}</h2>
                    <p className="mt-2 text-sm leading-relaxed text-[#4A453F]">{cap.desc}</p>
                  </HoverLiftCard>
                </Reveal>
              ))}
            </div>
            <div className="rounded-2xl border border-[#E6DDD0] bg-[#FAF7F2] p-7 lg:col-span-5">
              <h2 className="mb-2 text-xl font-bold text-[#161412]">Request Voice Agent Demo</h2>
              <p className="mb-6 text-sm text-[#4A453F]">
                Share your call volume and booking calendar workflow for a tailored deployment quote.
              </p>
              <LeadForm defaultService="AI Voice Agents & Automation" source="voice_agent_page" />
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}

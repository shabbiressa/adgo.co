'use client';

import React, {useState} from 'react';
import Link from 'next/link';
import {AnimatePresence, MotionConfig, motion} from 'motion/react';
import {ArrowRight, Bot, Code2, Lock, Megaphone, Search, ShieldCheck} from 'lucide-react';

const EASE_OUT_EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];

export function MotionProvider({children}: {children: React.ReactNode}) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}

export function Reveal({
  children,
  delay = 0,
  className = '',
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  return (
    <motion.div
      initial={{opacity: 0, y: 16}}
      whileInView={{opacity: 1, y: 0}}
      viewport={{once: true, amount: 0.12}}
      transition={{duration: 0.42, delay, ease: EASE_OUT_EXPO}}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function HoverLiftCard({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      whileHover={{y: -4}}
      transition={{duration: 0.18, ease: EASE_OUT_EXPO}}
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface PillarItem {
  id: string;
  label: string;
  title: string;
  summary: string;
  deliverables: string[];
  route: string;
  iconKey: 'search' | 'ads' | 'web' | 'voice';
}

const PILLARS: PillarItem[] = [
  {
    id: 'seo',
    label: '01. SEO',
    title: 'Technical & Local Search Architecture',
    summary:
      'Indexed URL equity preservation, schema.org graphs, Google Business Profile optimization, and authority links tracked weekly.',
    deliverables: ['Technical Crawl & Core Web Vitals', 'GBP Local Map Pack Execution', 'Editorial Authority Content'],
    route: '/services/seo-local-seo',
    iconKey: 'search',
  },
  {
    id: 'ads',
    label: '02. Paid Media',
    title: 'Meta & Google Performance Campaigns',
    summary:
      'Server-side conversion tracking, multi-angle creative sprints, and transparent ROAS pacing reported directly in your Client Portal.',
    deliverables: ['Search & Shopping Intent Funnels', 'Meta Conversion API Attribution', 'Creative Testing & Approvals'],
    route: '/services/paid-advertising',
    iconKey: 'ads',
  },
  {
    id: 'web',
    label: '03. Engineering',
    title: 'High-Converting Web & E-Commerce Systems',
    summary:
      'Custom Next.js and WordPress/WooCommerce builds engineered for sub-second speed, SEO preservation, and lead conversion.',
    deliverables: ['Custom UI/UX & Responsive Architecture', 'Checkout & CRM Pipeline Wiring', 'Staging & Launch QA'],
    route: '/services/website-design-development',
    iconKey: 'web',
  },
  {
    id: 'voice',
    label: '04. Voice AI',
    title: '24/7 AI Voice Agents & Lead Qualification',
    summary:
      'Conversational inbound reception that answers calls, qualifies prospects, books appointments, and escalates tickets automatically.',
    deliverables: ['24/7 Conversational Call Routing', 'Calendar & WhatsApp Booking', 'CRM & Ticket Escalation'],
    route: '/voice-agent',
    iconKey: 'voice',
  },
];

function PillarIcon({kind}: {kind: PillarItem['iconKey']}) {
  if (kind === 'search') return <Search className="h-5 w-5 text-[#D4AC7D] shrink-0" />;
  if (kind === 'ads') return <Megaphone className="h-5 w-5 text-[#D4AC7D] shrink-0" />;
  if (kind === 'web') return <Code2 className="h-5 w-5 text-[#D4AC7D] shrink-0" />;
  return <Bot className="h-5 w-5 text-[#D4AC7D] shrink-0" />;
}

export function HeroShowcase() {
  const [activeId, setActiveId] = useState<string>('seo');
  const current = PILLARS.find((p) => p.id === activeId) || PILLARS[0];

  return (
    <motion.div
      initial={{opacity: 0, y: 18}}
      animate={{opacity: 1, y: 0}}
      transition={{duration: 0.48, delay: 0.12, ease: EASE_OUT_EXPO}}
      className="w-full rounded-2xl border border-[#3E372E] bg-[#201D19]/95 p-6 shadow-2xl shadow-black/60"
    >
      <div className="flex items-center justify-between gap-4 border-b border-[#332E27] pb-4">
        <div>
          <div className="text-xs font-medium text-[#B8AFA3]">ADGO Delivery Architecture</div>
          <div className="mt-0.5 text-sm font-semibold text-white">
            Interactive Workspace & Execution Scope
          </div>
        </div>
        <Link
          href="/login"
          className="text-xs font-semibold text-[#D4AC7D] hover:text-[#EAD0AF] transition-colors whitespace-nowrap shrink-0"
        >
          Open Portal
        </Link>
      </div>

      {/* Interactive Switcher */}
      <div className="mt-4 grid grid-cols-2 gap-1.5 rounded-xl bg-[#161412] p-1.5 sm:grid-cols-4 border border-[#2C2721]">
        {PILLARS.map((item) => {
          const isActive = item.id === activeId;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveId(item.id)}
              className={`relative rounded-lg px-2.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                isActive ? 'text-white' : 'text-[#A39A8E] hover:text-[#EAE2D6]'
              }`}
            >
              {isActive && (
                <motion.span
                  layoutId="hero-pillar-indicator"
                  transition={{type: 'spring', stiffness: 420, damping: 32}}
                  className="absolute inset-0 rounded-lg bg-[#B48453]"
                />
              )}
              <span className="relative z-10">{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Animated Content Frame */}
      <div className="mt-4 min-h-[210px] rounded-xl border border-[#332E27] bg-[#161412]/85 p-5">
        <AnimatePresence mode="wait">
          <motion.div
            key={current.id}
            initial={{opacity: 0, y: 8}}
            animate={{opacity: 1, y: 0}}
            exit={{opacity: 0, y: -6}}
            transition={{duration: 0.2, ease: EASE_OUT_EXPO}}
            className="space-y-4"
          >
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#3E372E] bg-[#211E1A]">
                <PillarIcon kind={current.iconKey} />
              </div>
              <div>
                <h2 className="text-base font-semibold text-white">{current.title}</h2>
                <p className="mt-1 text-xs leading-relaxed text-[#D8CEC0]">{current.summary}</p>
              </div>
            </div>

            <div className="space-y-2 border-t border-[#2E2922] pt-3">
              {current.deliverables.map((del) => (
                <div key={del} className="flex items-center justify-between text-xs text-[#D8CEC0]">
                  <span>{del}</span>
                  <span className="font-mono text-[11px] text-[#D4AC7D]">Tracked</span>
                </div>
              ))}
            </div>

            <div className="pt-1">
              <Link
                href={current.route}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#D4AC7D] hover:text-[#EAD0AF]"
              >
                Explore Scope Details
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#332E27] pt-4 text-xs text-[#B8AFA3]">
        <span className="inline-flex items-center gap-1.5">
          <Lock className="h-3.5 w-3.5 text-[#D4AC7D]" />
          AES-256 Vault
        </span>
        <span className="inline-flex items-center gap-1.5">
          <ShieldCheck className="h-3.5 w-3.5 text-[#D4AC7D]" />
          Signed PDF Agreements
        </span>
        <Link href="/pricing" className="font-medium text-white hover:text-[#D4AC7D] transition-colors">
          View Plans
        </Link>
      </div>
    </motion.div>
  );
}

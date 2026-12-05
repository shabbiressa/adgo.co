'use client';

import React, {useState} from 'react';
import Link from 'next/link';
import {ArrowRight, Mail, MapPin, Phone} from 'lucide-react';
import {AdgoLogo} from '@/components/public/AdgoLogo';

export function SiteFooter() {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'done' | 'error'>('idle');
  const [msg, setMsg] = useState('');

  async function handleSubscribe(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    setStatus('loading');
    try {
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({type: 'newsletter', email}),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed');
      setStatus('done');
      setMsg(data.message || 'Subscribed.');
      setEmail('');
    } catch (err) {
      setStatus('error');
      setMsg(err instanceof Error ? err.message : 'Subscription failed.');
    }
  }

  return (
    <footer className="bg-[#161412] text-[#D8CEC0] border-t border-[#332E27]">
      <div className="mx-auto max-w-7xl px-6 py-16">
        <div className="grid grid-cols-1 gap-12 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-4">
            <Link href="/" className="inline-block" aria-label="ADGO Digital Home">
              <AdgoLogo variant="dark" className="h-11 w-auto" />
            </Link>
            <p className="text-sm leading-relaxed text-[#B8AFA3]">
              Full-service digital marketing, custom software, and AI automation agency serving businesses across Pakistan, the UK, the US, and Europe.
            </p>
            <div className="space-y-2 pt-2 text-xs text-[#B8AFA3]">
              <div className="flex items-start gap-2">
                <MapPin className="h-4 w-4 shrink-0 text-[#D4AC7D] mt-0.5" />
                <span>Trade Center, Gulberg Greens Block B, Islamabad, Pakistan</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="h-4 w-4 shrink-0 text-[#D4AC7D]" />
                <span>+92 333 6660781</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="h-4 w-4 shrink-0 text-[#D4AC7D]" />
                <span>support@adgodigital.co</span>
              </div>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-4">Agency</h3>
            <ul className="space-y-2.5 text-sm text-[#B8AFA3]">
              <li><Link href="/about-us" className="hover:text-[#D4AC7D] transition-colors">About Us</Link></li>
              <li><Link href="/services" className="hover:text-[#D4AC7D] transition-colors">All Services</Link></li>
              <li><Link href="/voice-agent" className="hover:text-[#D4AC7D] transition-colors">AI Voice Agents</Link></li>
              <li><Link href="/portfolio" className="hover:text-[#D4AC7D] transition-colors">Portfolio</Link></li>
              <li><Link href="/team" className="hover:text-[#D4AC7D] transition-colors">Leadership Team</Link></li>
              <li><Link href="/pricing" className="hover:text-[#D4AC7D] transition-colors">Packages & Pricing</Link></li>
              <li><Link href="/blog" className="hover:text-[#D4AC7D] transition-colors">Insights Blog</Link></li>
              <li><Link href="/contact" className="hover:text-[#D4AC7D] transition-colors">Contact Us</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-4">Client & Platform</h3>
            <ul className="space-y-2.5 text-sm text-[#B8AFA3]">
              <li><Link href="/onboarding" className="hover:text-[#D4AC7D] transition-colors">Start Onboarding</Link></li>
              <li><Link href="/login" className="hover:text-[#D4AC7D] transition-colors">Client Portal Login</Link></li>
              <li><Link href="/register" className="hover:text-[#D4AC7D] transition-colors">Create Client Account</Link></li>
              <li><Link href="/admin" className="hover:text-[#D4AC7D] transition-colors">Super Admin Console</Link></li>
              <li><Link href="/privacy-policy" className="hover:text-[#D4AC7D] transition-colors">Privacy Policy</Link></li>
              <li><Link href="/terms-and-conditions" className="hover:text-[#D4AC7D] transition-colors">Terms & Conditions</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-4">Growth Dispatch</h3>
            <p className="text-sm text-[#B8AFA3] mb-4">
              Receive actionable SEO, paid media, and automation notes directly from our strategy desk.
            </p>
            <form onSubmit={handleSubscribe} className="space-y-2">
              <div className="flex gap-2">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.com"
                  className="w-full rounded-lg border border-[#3E372E] bg-[#211E1A] px-3 py-2 text-sm text-white placeholder:text-[#8A8075] focus:border-[#B48453] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={status === 'loading'}
                  aria-label="Subscribe"
                  className="inline-flex items-center justify-center rounded-lg bg-[#B48453] px-3.5 py-2 text-white hover:bg-[#9A6F42] disabled:opacity-60 transition-colors"
                >
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
              {msg && (
                <p className={`text-xs ${status === 'error' ? 'text-rose-400' : 'text-emerald-400'}`}>
                  {msg}
                </p>
              )}
            </form>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-[#332E27] pt-8 text-xs text-[#8A8075] sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} ADGO Digital (Pvt.) Ltd. All rights reserved.</p>
          <div className="flex items-center gap-6">
            <Link href="/privacy-policy" className="hover:text-[#D4AC7D] transition-colors">Privacy</Link>
            <Link href="/terms-and-conditions" className="hover:text-[#D4AC7D] transition-colors">Terms</Link>
            <Link href="/sitemap.xml" className="hover:text-[#D4AC7D] transition-colors">Sitemap</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

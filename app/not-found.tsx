import Link from 'next/link';
import {ArrowLeft, Compass} from 'lucide-react';
import {SiteHeader} from '@/components/public/SiteHeader';
import {SiteFooter} from '@/components/public/SiteFooter';

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col bg-[#FAF7F2] text-[#161412]">
      <SiteHeader />
      <main className="flex flex-1 items-center justify-center px-6 py-24">
        <div className="w-full max-w-lg rounded-2xl border border-[#E6DDD0] bg-white p-10 text-center shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[#C59B6D]/40 bg-[#FAF7F2] text-[#9A6F42]">
            <Compass className="h-6 w-6" />
          </div>
          <p className="mt-5 font-mono text-xs font-semibold uppercase tracking-[0.2em] text-[#9A6F42]">
            404 — Page Not Found
          </p>
          <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-[#161412]">
            This ADGO Digital page has moved or does not exist
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#4A453F]">
            Explore our digital marketing services, AI Voice Agents, growth packages, or return to the homepage.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-lg bg-[#B48453] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#9A6F42]"
            >
              <ArrowLeft className="h-4 w-4" />
              Return Home
            </Link>
            <Link
              href="/services"
              className="rounded-lg border border-[#D8CEC0] px-5 py-2.5 text-sm font-medium text-[#161412] transition-colors hover:bg-[#FAF7F2]"
            >
              Explore Services
            </Link>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}

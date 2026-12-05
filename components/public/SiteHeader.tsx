'use client';

import React, {useState} from 'react';
import Link from 'next/link';
import {usePathname} from 'next/navigation';
import {AnimatePresence, motion} from 'motion/react';
import {ArrowRight, Menu, X} from 'lucide-react';
import {AdgoLogo} from '@/components/public/AdgoLogo';
import {useAuth} from '@/components/auth/AuthProvider';

const HEADER_LINKS = [
  {href: '/', label: 'Home'},
  {href: '/about-us', label: 'About Us'},
  {href: '/services', label: 'Services'},
  {href: '/voice-agent', label: 'Voice Agent'},
  {href: '/portfolio', label: 'Portfolio'},
  {href: '/team', label: 'Team'},
  {href: '/blog', label: 'Blogs'},
  {href: '/contact', label: 'Contact Us'},
];

export function SiteHeader() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();
  const {user} = useAuth();

  const portalHref =
    user && user.role !== 'client'
      ? '/admin'
      : user
        ? '/client/dashboard'
        : '/login';

  return (
    <header className="sticky top-0 z-40 border-b border-[#E6DDD0]/90 bg-[#FAF7F2]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-6 py-3">
        <Link
          href="/"
          className="shrink-0 transition-opacity hover:opacity-85"
          aria-label="ADGO Digital Home"
        >
          <AdgoLogo variant="light" className="h-9 w-auto sm:h-10" />
        </Link>

        <nav className="hidden lg:flex items-center gap-5 xl:gap-6 text-[13px] font-medium text-[#4A453F]">
          {HEADER_LINKS.map((item) => {
            const active =
              item.href === '/'
                ? pathname === '/'
                : pathname?.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`relative py-1 transition-colors whitespace-nowrap shrink-0 ${
                  active ? 'text-[#161412] font-semibold' : 'hover:text-[#161412]'
                }`}
              >
                {item.label}
                {active && (
                  <motion.span
                    layoutId="header-active-underline"
                    transition={{type: 'spring', stiffness: 450, damping: 36}}
                    className="absolute inset-x-0 -bottom-0.5 h-0.5 bg-[#B48453]"
                  />
                )}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <Link
            href="/contact"
            className="hidden sm:inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#B48453] px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-[#B48453]/25 hover:bg-[#9A6F42] active:scale-[0.98] transition-all whitespace-nowrap shrink-0"
          >
            <span>Let’s Talk</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          <button
            type="button"
            aria-label="Toggle navigation menu"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex lg:hidden h-11 w-11 items-center justify-center rounded-lg border border-[#E6DDD0] text-[#3B3630] hover:bg-[#F3ECE1]"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{opacity: 0, height: 0}}
            animate={{opacity: 1, height: 'auto'}}
            exit={{opacity: 0, height: 0}}
            transition={{duration: 0.2, ease: [0.16, 1, 0.3, 1]}}
            className="overflow-hidden border-t border-[#E6DDD0] bg-[#FAF7F2] px-6 lg:hidden"
          >
            <div className="flex flex-col gap-2 py-4 text-sm font-medium text-[#3B3630]">
              {HEADER_LINKS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="py-2 hover:text-[#B48453]"
                >
                  {item.label}
                </Link>
              ))}
              <Link
                href={portalHref}
                onClick={() => setMobileOpen(false)}
                className="py-2 text-[#9A6F42] font-semibold"
              >
                {user ? 'Open Dashboard' : 'Client & Admin Portal'}
              </Link>
              <Link
                href="/contact"
                onClick={() => setMobileOpen(false)}
                className="mt-2 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#B48453] px-5 py-3 text-sm font-semibold text-white hover:bg-[#9A6F42]"
              >
                <span>Let’s Talk</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}

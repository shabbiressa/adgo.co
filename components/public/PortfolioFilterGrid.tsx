'use client';

import React, {useState} from 'react';
import Link from 'next/link';
import {AnimatePresence, motion} from 'motion/react';
import {ArrowUpRight} from 'lucide-react';

export interface PortfolioItem {
  id: string;
  slug: string;
  title: string;
  category: string;
  client_industry: string;
  summary: string;
  challenge: string;
  solution: string;
  before_after_json: string;
  technologies_json: string;
}

export function PortfolioFilterGrid({projects}: {projects: PortfolioItem[]}) {
  const categories = ['All', ...Array.from(new Set(projects.map((p) => p.category)))];
  const [active, setActive] = useState('All');

  const visible = active === 'All' ? projects : projects.filter((p) => p.category === active);

  return (
    <div className="space-y-8">
      <div className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-[#E6DDD0] bg-[#F5EFE6] p-1">
        {categories.map((cat) => {
          const isActive = active === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setActive(cat)}
              className={`relative rounded-lg px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                isActive ? 'text-white' : 'text-[#4A453F] hover:text-[#161412]'
              }`}
            >
              {isActive && (
                <motion.span
                  layoutId="portfolio-filter-active"
                  transition={{type: 'spring', stiffness: 420, damping: 32}}
                  className="absolute inset-0 rounded-lg bg-[#161412]"
                />
              )}
              <span className="relative z-10">{cat}</span>
            </button>
          );
        })}
      </div>

      <motion.div layout className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        <AnimatePresence mode="popLayout">
          {visible.map((project) => {
            const beforeAfter: Array<{label: string; before: string; after: string}> = JSON.parse(
              project.before_after_json || '[]'
            );
            const techs: string[] = JSON.parse(project.technologies_json || '[]');

            return (
              <motion.article
                layout
                key={project.id}
                initial={{opacity: 0, y: 12}}
                animate={{opacity: 1, y: 0}}
                exit={{opacity: 0, scale: 0.97}}
                whileHover={{y: -4}}
                transition={{duration: 0.24, ease: [0.16, 1, 0.3, 1]}}
                className="flex flex-col justify-between rounded-xl border border-[#E6DDD0] bg-white p-7 transition-colors hover:border-[#B48453]"
              >
                <div>
                  <div className="text-xs font-medium text-[#7A7167]">
                    {project.category} · {project.client_industry}
                  </div>
                  <h3 className="mt-2 text-xl font-semibold text-[#161412] leading-snug">
                    {project.title}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-[#4A453F]">{project.summary}</p>

                  <div className="mt-5 space-y-2 border-t border-[#F0EAE0] pt-4 text-xs text-[#4A453F]">
                    <p>
                      <strong className="text-[#161412]">Challenge:</strong> {project.challenge}
                    </p>
                    <p>
                      <strong className="text-[#161412]">Architecture:</strong> {project.solution}
                    </p>
                  </div>

                  {beforeAfter.length > 0 && (
                    <div className="mt-5 space-y-2 border-t border-[#F0EAE0] pt-4">
                      {beforeAfter.map((ba, idx) => (
                        <div key={idx} className="text-xs">
                          <div className="font-medium text-[#161412]">{ba.label}</div>
                          <div className="mt-0.5 text-[#6E675F]">
                            Before: {ba.before} · After:{' '}
                            <span className="text-[#9A6F42] font-semibold">{ba.after}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="mt-6 flex items-center justify-between border-t border-[#F0EAE0] pt-4">
                  <span className="text-xs text-[#6E675F] truncate max-w-[200px]">
                    {techs.join(' · ')}
                  </span>
                  <Link
                    href="/onboarding"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#9A6F42] hover:text-[#161412] whitespace-nowrap shrink-0 transition-colors"
                  >
                    Start Similar
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </motion.article>
            );
          })}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}

'use client';

import React, {useState} from 'react';
import {AnimatePresence, motion} from 'motion/react';
import {ChevronDown} from 'lucide-react';

export interface FaqItem {
  id?: string;
  question: string;
  answer: string;
  category?: string;
}

export function FaqAccordion({items}: {items: FaqItem[]}) {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <div className="divide-y divide-[#E6DDD0] border-y border-[#E6DDD0]">
      {items.map((item, idx) => {
        const isOpen = openIdx === idx;
        return (
          <div key={item.id || idx} className="py-5">
            <button
              type="button"
              onClick={() => setOpenIdx(isOpen ? null : idx)}
              className="flex w-full items-center justify-between gap-4 text-left group"
            >
              <span
                className={`text-base font-semibold transition-colors ${
                  isOpen ? 'text-[#9A6F42]' : 'text-[#161412] group-hover:text-[#9A6F42]'
                }`}
              >
                {item.question}
              </span>
              <ChevronDown
                className={`h-5 w-5 shrink-0 text-[#6E675F] transition-transform duration-200 ${
                  isOpen ? 'rotate-180 text-[#9A6F42]' : ''
                }`}
              />
            </button>
            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div
                  initial={{opacity: 0, height: 0}}
                  animate={{opacity: 1, height: 'auto'}}
                  exit={{opacity: 0, height: 0}}
                  transition={{duration: 0.22, ease: [0.16, 1, 0.3, 1]}}
                  className="overflow-hidden"
                >
                  <p className="mt-3 text-sm leading-relaxed text-[#4A453F] max-w-3xl">
                    {item.answer}
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}

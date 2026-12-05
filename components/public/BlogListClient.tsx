'use client';

import React, {useState} from 'react';
import Link from 'next/link';
import {ArrowRight, Search} from 'lucide-react';

export interface BlogSummary {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  author_name: string;
  reading_time: string;
  published_at: string;
}

export function BlogListClient({posts}: {posts: BlogSummary[]}) {
  const categories = ['All', ...Array.from(new Set(posts.map((p) => p.category)))];
  const [activeCategory, setActiveCategory] = useState('All');
  const [query, setQuery] = useState('');

  const filtered = posts.filter((p) => {
    const matchCat = activeCategory === 'All' || p.category === activeCategory;
    const matchSearch =
      !query.trim() ||
      p.title.toLowerCase().includes(query.toLowerCase()) ||
      p.excerpt.toLowerCase().includes(query.toLowerCase());
    return matchCat && matchSearch;
  });

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setActiveCategory(cat)}
              className={`rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                activeCategory === cat
                  ? 'bg-[#161412] text-white'
                  : 'border border-[#E6DDD0] bg-white text-[#4A453F] hover:bg-[#FAF7F2]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A8075]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search articles..."
            className="w-full rounded-lg border border-[#E6DDD0] bg-white pl-9 pr-3.5 py-2 text-sm text-[#161412] focus:border-[#B48453] focus:outline-none"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-[#E6DDD0] bg-[#FAF7F2] p-12 text-center text-sm text-[#5C554D]">
          No articles matched your search. Try resetting the category filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((post) => (
            <article
              key={post.id}
              className="flex flex-col justify-between rounded-xl border border-[#E6DDD0] bg-white p-6 hover:border-[#B48453] transition-colors"
            >
              <div>
                <div className="text-xs font-medium text-[#7A7167]">
                  {post.category} · {post.published_at} · {post.reading_time}
                </div>
                <h2 className="mt-2.5 text-lg font-bold text-[#161412] leading-snug">
                  <Link href={`/blog-details/${post.slug}`} className="hover:text-[#9A6F42] transition-colors">
                    {post.title}
                  </Link>
                </h2>
                <p className="mt-2.5 text-sm leading-relaxed text-[#4A453F]">{post.excerpt}</p>
              </div>
              <div className="mt-6 flex items-center justify-between border-t border-[#F0EAE0] pt-4 text-xs">
                <span className="text-[#7A7167]">{post.author_name}</span>
                <Link
                  href={`/blog-details/${post.slug}`}
                  className="inline-flex items-center gap-1 font-semibold text-[#9A6F42] hover:text-[#161412] transition-colors"
                >
                  Read Article
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

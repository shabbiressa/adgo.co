import React from 'react';
import type {Metadata} from 'next';
import {SiteHeader} from '@/components/public/SiteHeader';
import {SiteFooter} from '@/components/public/SiteFooter';
import {BlogListClient, type BlogSummary} from '@/components/public/BlogListClient';
import {dbQuery} from '@/lib/db';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Digital Marketing Blogs Pakistan | Tips & Trends',
  description:
    'Get the latest digital marketing tips, strategies, PPC guides, social media trends & web design insights to grow your business online in Pakistan.',
  alternates: {canonical: '/blog'},
};

export default async function BlogIndexPage() {
  const posts = await dbQuery<BlogSummary>(
    "SELECT id, slug, title, excerpt, category, author_name, reading_time, published_at FROM blog_posts WHERE status = 'published' ORDER BY published_at DESC"
  );

  return (
    <div className="min-h-screen bg-white text-[#161412]">
      <SiteHeader />
      <main>
        <section className="relative overflow-hidden bg-[#161412] py-20 text-white">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(180,132,83,0.18),transparent_60%)]"
          />
          <div className="relative mx-auto max-w-7xl px-6">
            <p className="text-sm font-medium text-[#D4AC7D]">Editorial & Playbooks</p>
            <h1 className="mt-3 text-4xl font-bold tracking-tight sm:text-5xl">
              Digital Marketing, SEO & Automation Insights
            </h1>
            <p className="mt-4 max-w-2xl text-base text-[#D8CEC0]">
              Practical field notes from our Islamabad strategy, engineering, and paid media teams.
            </p>
          </div>
        </section>

        <section className="py-16">
          <div className="mx-auto max-w-7xl px-6">
            <BlogListClient posts={posts} />
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}

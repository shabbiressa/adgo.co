import React from 'react';
import Link from 'next/link';
import {notFound} from 'next/navigation';
import type {Metadata} from 'next';
import {ArrowLeft, ArrowRight} from 'lucide-react';
import {SiteHeader} from '@/components/public/SiteHeader';
import {SiteFooter} from '@/components/public/SiteFooter';
import {dbGet, dbQuery} from '@/lib/db';

export const dynamic = 'force-dynamic';

interface BlogPostRow {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  category: string;
  tags_json: string;
  author_name: string;
  author_role: string;
  reading_time: string;
  meta_title: string;
  meta_description: string;
  published_at: string;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{slug: string}>;
}): Promise<Metadata> {
  const {slug} = await params;
  const post = await dbGet<BlogPostRow>(
    "SELECT title, meta_title, meta_description FROM blog_posts WHERE slug = ? AND status = 'published'",
    [slug]
  );
  if (!post) return {title: 'Article Not Found'};
  return {
    title: post.meta_title || post.title,
    description: post.meta_description,
    alternates: {canonical: `/blog-details/${slug}`},
  };
}

export default async function BlogDetailPage({
  params,
}: {
  params: Promise<{slug: string}>;
}) {
  const {slug} = await params;
  const post = await dbGet<BlogPostRow>(
    "SELECT * FROM blog_posts WHERE slug = ? AND status = 'published'",
    [slug]
  );
  if (!post) {
    notFound();
  }

  const related = await dbQuery<{
    slug: string;
    title: string;
    category: string;
    reading_time: string;
  }>(
    "SELECT slug, title, category, reading_time FROM blog_posts WHERE slug != ? AND status = 'published' ORDER BY published_at DESC LIMIT 3",
    [slug]
  );

  const tags: string[] = JSON.parse(post.tags_json || '[]');

  const articleSchema = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: post.title,
    description: post.excerpt,
    datePublished: post.published_at,
    author: {
      '@type': 'Person',
      name: post.author_name,
    },
    publisher: {
      '@type': 'Organization',
      name: 'ADGO Digital',
      url: 'https://www.adgodigital.co',
    },
  };

  const paragraphs = post.content.split('\n\n');

  return (
    <div className="min-h-screen bg-white text-[#161412]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{__html: JSON.stringify(articleSchema)}}
      />
      <SiteHeader />

      <main className="py-16">
        <article className="mx-auto max-w-3xl px-6">
          <Link
            href="/blog"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6E675F] hover:text-[#9A6F42] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Blog
          </Link>

          <div className="mt-6 text-xs font-medium text-[#7A7167]">
            {post.category} · {post.published_at} · {post.reading_time}
          </div>

          <h1 className="mt-3 text-3xl font-bold tracking-tight text-[#161412] sm:text-4xl">
            {post.title}
          </h1>

          <div className="mt-4 flex items-center gap-3 border-b border-[#E6DDD0] pb-6 text-xs text-[#6E675F]">
            <span className="font-semibold text-[#161412]">{post.author_name}</span>
            <span>·</span>
            <span>{post.author_role}</span>
            {tags.length > 0 && (
              <>
                <span>·</span>
                <span>{tags.join(', ')}</span>
              </>
            )}
          </div>

          <div className="mt-8 space-y-5 text-base leading-relaxed text-[#3B3630]">
            {paragraphs.map((block, idx) => {
              if (block.startsWith('## ')) {
                return (
                  <h2 key={idx} className="pt-4 text-xl font-bold text-[#161412]">
                    {block.replace(/^##\s+/, '')}
                  </h2>
                );
              }
              return <p key={idx}>{block}</p>;
            })}
          </div>

          <div className="mt-12 rounded-2xl border border-[#332E27] bg-[#161412] p-8 text-white flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h3 className="text-lg font-bold">Need execution support for your business?</h3>
              <p className="mt-1 text-sm text-[#D8CEC0]">
                Explore our transparent packages or talk to our Islamabad strategy team.
              </p>
            </div>
            <Link
              href="/onboarding"
              className="inline-flex items-center gap-2 rounded-lg bg-[#B48453] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#9A6F42] transition-colors shrink-0"
            >
              Get Started
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </article>

        {related.length > 0 && (
          <section className="mx-auto mt-16 max-w-5xl border-t border-[#E6DDD0] px-6 pt-12">
            <h2 className="text-xl font-bold text-[#161412] mb-6">Related Articles</h2>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              {related.map((r) => (
                <Link
                  key={r.slug}
                  href={`/blog-details/${r.slug}`}
                  className="rounded-xl border border-[#E6DDD0] p-5 hover:border-[#B48453] transition-colors"
                >
                  <div className="text-xs text-[#7A7167]">
                    {r.category} · {r.reading_time}
                  </div>
                  <div className="mt-2 text-sm font-semibold text-[#161412]">{r.title}</div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}

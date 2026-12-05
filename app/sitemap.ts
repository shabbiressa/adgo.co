import type {MetadataRoute} from 'next';
import {dbQuery} from '@/lib/db';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl =
    process.env.APP_URL && process.env.APP_URL !== 'MY_APP_URL'
      ? process.env.APP_URL.replace(/\/$/, '')
      : 'https://www.adgodigital.co';

  const coreRoutes = [
    '/',
    '/about-us',
    '/services',
    '/voice-agent',
    '/portfolio',
    '/team',
    '/pricing',
    '/blog',
    '/contact',
    '/privacy-policy',
    '/terms-and-conditions',
  ];

  const [services, blogs] = await Promise.all([
    dbQuery<{slug: string}>('SELECT slug FROM service_pages WHERE is_published = 1'),
    dbQuery<{slug: string; published_at: string}>(
      "SELECT slug, published_at FROM blog_posts WHERE status = 'published'"
    ),
  ]);

  const now = new Date();
  return [
    ...coreRoutes.map((route) => ({
      url: `${baseUrl}${route === '/' ? '' : route}`,
      lastModified: now,
      changeFrequency: 'weekly' as const,
      priority: route === '/' ? 1.0 : 0.85,
    })),
    ...services.map((s) => ({
      url: `${baseUrl}/services/${s.slug}`,
      lastModified: now,
      changeFrequency: 'monthly' as const,
      priority: 0.8,
    })),
    ...blogs.map((b) => ({
      url: `${baseUrl}/blog-details/${b.slug}`,
      lastModified: new Date(b.published_at || now),
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    })),
  ];
}

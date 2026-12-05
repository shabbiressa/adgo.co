import {NextResponse} from 'next/server';
import {dbQuery} from '@/lib/db';
import {getSiteConfig} from '@/lib/workflows';

export async function GET() {
  try {
    const [config, packages, services, portfolio, team, faqs, blogs, testimonials] =
      await Promise.all([
        getSiteConfig(),
        dbQuery('SELECT * FROM packages WHERE is_published = 1 ORDER BY sort_order ASC'),
        dbQuery(
          'SELECT id, slug, parent_slug, title, short_description, meta_title, meta_description FROM service_pages WHERE is_published = 1 ORDER BY sort_order ASC'
        ),
        dbQuery('SELECT * FROM portfolio_projects WHERE is_published = 1 ORDER BY sort_order ASC'),
        dbQuery('SELECT * FROM team_members WHERE is_published = 1 ORDER BY sort_order ASC'),
        dbQuery('SELECT * FROM faqs WHERE is_published = 1 ORDER BY sort_order ASC'),
        dbQuery(
          "SELECT id, slug, title, excerpt, category, author_name, reading_time, published_at FROM blog_posts WHERE status = 'published' ORDER BY published_at DESC"
        ),
        dbQuery(
          'SELECT * FROM testimonials WHERE is_published = 1 AND is_verified = 1 ORDER BY created_at DESC'
        ),
      ]);

    return NextResponse.json({
      config,
      packages,
      services,
      portfolio,
      team,
      faqs,
      blogs,
      testimonials,
    });
  } catch (err) {
    console.error('Public site API error:', err);
    return NextResponse.json({error: 'Failed to load public site data.'}, {status: 500});
  }
}

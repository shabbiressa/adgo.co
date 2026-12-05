import {NextRequest, NextResponse} from 'next/server';
import {ADMIN_ROLES, logAudit, requireAuth} from '@/lib/auth';
import {dbExec} from '@/lib/db';
import {generateId} from '@/lib/crypto';

export async function POST(req: NextRequest) {
  const authResult = await requireAuth(req, ADMIN_ROLES);
  if (authResult.error) return authResult.error;

  const body = await req.json();
  const {entity, data} = body;
  const now = new Date().toISOString();

  if (entity === 'site_config') {
    await dbExec(
      'UPDATE cms_settings SET setting_value = ?, updated_at = ? WHERE setting_key = ?',
      [JSON.stringify(data), now, 'site_config']
    );
    await logAudit({
      actorId: authResult.ctx.user.id,
      actorEmail: authResult.ctx.user.email,
      action: 'cms.site_config_updated',
      targetType: 'cms_settings',
      targetId: 'site_config',
    });
    return NextResponse.json({ok: true});
  }

  if (entity === 'blog_post') {
    const id = data.id || generateId('blog');
    const slug =
      data.slug ||
      String(data.title || 'post')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
    if (data.id) {
      await dbExec(
        `UPDATE blog_posts SET title = ?, excerpt = ?, content = ?, category = ?, reading_time = ?, meta_title = ?, meta_description = ?, status = ?, published_at = ? WHERE id = ?`,
        [
          data.title,
          data.excerpt || '',
          data.content || '',
          data.category || 'Digital Strategy',
          data.reading_time || '5 min read',
          data.meta_title || data.title,
          data.meta_description || data.excerpt || '',
          data.status || 'published',
          data.published_at || now.slice(0, 10),
          data.id,
        ]
      );
    } else {
      await dbExec(
        `INSERT INTO blog_posts (id, slug, title, excerpt, content, category, tags_json, author_name, author_role, reading_time, meta_title, meta_description, status, published_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          id,
          slug,
          data.title,
          data.excerpt || '',
          data.content || '',
          data.category || 'Digital Strategy',
          JSON.stringify(data.tags || [data.category || 'Digital Strategy']),
          data.author_name || authResult.ctx.user.full_name,
          'Editorial Team',
          data.reading_time || '5 min read',
          data.meta_title || data.title,
          data.meta_description || data.excerpt || '',
          data.status || 'published',
          data.published_at || now.slice(0, 10),
        ]
      );
    }
    return NextResponse.json({ok: true, id});
  }

  if (entity === 'service_page') {
    if (data.id) {
      await dbExec(
        `UPDATE service_pages SET title = ?, short_description = ?, overview = ?, meta_title = ?, meta_description = ?, is_published = ? WHERE id = ?`,
        [
          data.title,
          data.short_description,
          data.overview,
          data.meta_title,
          data.meta_description,
          data.is_published ? 1 : 0,
          data.id,
        ]
      );
      return NextResponse.json({ok: true});
    }
  }

  if (entity === 'seo_metadata') {
    if (data.id) {
      await dbExec(
        `UPDATE seo_metadata SET meta_title = ?, meta_description = ?, focus_keyword = ?, canonical_url = ?, robots = ?, updated_at = ? WHERE id = ?`,
        [
          data.meta_title,
          data.meta_description,
          data.focus_keyword || '',
          data.canonical_url,
          data.robots || 'index,follow',
          now,
          data.id,
        ]
      );
      return NextResponse.json({ok: true});
    }
  }

  if (entity === 'redirect') {
    const id = generateId('rdr');
    await dbExec(
      'INSERT INTO redirects (id, source_path, target_path, status_code, is_active, created_at) VALUES (?, ?, ?, ?, 1, ?)',
      [id, data.source_path, data.target_path, Number(data.status_code || 301), now]
    );
    return NextResponse.json({ok: true, id});
  }

  if (entity === 'faq') {
    const id = data.id || generateId('faq');
    if (data.id) {
      await dbExec('UPDATE faqs SET question = ?, answer = ?, category = ?, is_published = ? WHERE id = ?', [
        data.question,
        data.answer,
        data.category || 'General',
        data.is_published ? 1 : 0,
        data.id,
      ]);
    } else {
      await dbExec(
        'INSERT INTO faqs (id, question, answer, category, is_published, sort_order) VALUES (?, ?, ?, ?, 1, 99)',
        [id, data.question, data.answer, data.category || 'General']
      );
    }
    return NextResponse.json({ok: true, id});
  }

  if (entity === 'testimonial') {
    const id = data.id || generateId('tst');
    if (data.id) {
      await dbExec(
        'UPDATE testimonials SET is_verified = ?, is_published = ? WHERE id = ?',
        [data.is_verified ? 1 : 0, data.is_published ? 1 : 0, data.id]
      );
    } else {
      await dbExec(
        `INSERT INTO testimonials (id, author_name, author_role, company_name, quote, outcome, is_verified, is_published, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          id,
          data.author_name,
          data.author_role || 'Founder',
          data.company_name,
          data.quote,
          data.outcome || '',
          data.is_verified ? 1 : 0,
          data.is_published ? 1 : 0,
          now,
        ]
      );
    }
    return NextResponse.json({ok: true, id});
  }

  if (entity === 'portfolio') {
    const id = data.id || generateId('prt');
    const slug =
      data.slug ||
      String(data.title || 'project')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
    await dbExec(
      `INSERT INTO portfolio_projects (id, slug, title, category, client_industry, summary, challenge, solution, before_after_json, technologies_json, is_featured, is_published, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 1, 50)`,
      [
        id,
        slug,
        data.title,
        data.category || 'Web Development',
        data.client_industry || 'Business',
        data.summary || '',
        data.challenge || '',
        data.solution || '',
        JSON.stringify(data.before_after || []),
        JSON.stringify(data.technologies || []),
      ]
    );
    return NextResponse.json({ok: true, id});
  }

  if (entity === 'media') {
    const id = generateId('med');
    await dbExec(
      'INSERT INTO media_library (id, title, file_type, url, alt_text, uploaded_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [id, data.title, data.file_type || 'image', data.url, data.alt_text || data.title, authResult.ctx.user.email, now]
    );
    return NextResponse.json({ok: true, id});
  }

  return NextResponse.json({error: 'Unsupported CMS entity.'}, {status: 400});
}

export async function DELETE(req: NextRequest) {
  const authResult = await requireAuth(req, ADMIN_ROLES);
  if (authResult.error) return authResult.error;
  const entity = req.nextUrl.searchParams.get('entity');
  const id = req.nextUrl.searchParams.get('id');
  if (!entity || !id) return NextResponse.json({error: 'Entity and id required.'}, {status: 400});

  const tableMap: Record<string, string> = {
    blog_post: 'blog_posts',
    faq: 'faqs',
    redirect: 'redirects',
    testimonial: 'testimonials',
    portfolio: 'portfolio_projects',
    media: 'media_library',
  };
  const table = tableMap[entity];
  if (!table) return NextResponse.json({error: 'Invalid entity.'}, {status: 400});

  await dbExec(`DELETE FROM ${table} WHERE id = ?`, [id]);
  return NextResponse.json({ok: true});
}

import {NextRequest, NextResponse} from 'next/server';
import {ADMIN_ROLES, requireAuth} from '@/lib/auth';
import {dbExec} from '@/lib/db';
import {generateId} from '@/lib/crypto';

export async function POST(req: NextRequest) {
  const authResult = await requireAuth(req, ADMIN_ROLES);
  if (authResult.error) return authResult.error;

  const body = await req.json();
  const id = body.id || generateId('pkg');
  const slug =
    body.slug ||
    String(body.name || 'package')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

  await dbExec(
    `INSERT INTO packages (
      id, slug, name, tagline, monthly_price, currency, billing_frequency,
      deposit_percent, second_payment_days, duration_months, social_posts_count,
      ad_management, seo_included, gmb_included, website_included, included_ad_spend,
      services_json, deliverables_json, terms_summary, is_featured, is_published, sort_order
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      slug,
      body.name,
      body.tagline || '',
      Number(body.monthly_price || 40000),
      body.currency || 'PKR',
      body.billing_frequency || 'monthly',
      Number(body.deposit_percent || 50),
      Number(body.second_payment_days || 14),
      Number(body.duration_months || 3),
      Number(body.social_posts_count || 0),
      body.ad_management ? 1 : 0,
      body.seo_included ? 1 : 0,
      body.gmb_included ? 1 : 0,
      body.website_included ? 1 : 0,
      body.included_ad_spend || 'Client-funded',
      JSON.stringify(body.services || []),
      JSON.stringify(body.deliverables || []),
      body.terms_summary || '',
      body.is_featured ? 1 : 0,
      body.is_published !== false ? 1 : 0,
      Number(body.sort_order || 10),
    ]
  );

  return NextResponse.json({ok: true, id});
}

export async function PATCH(req: NextRequest) {
  const authResult = await requireAuth(req, ADMIN_ROLES);
  if (authResult.error) return authResult.error;

  const body = await req.json();
  if (!body.id) return NextResponse.json({error: 'Package id required.'}, {status: 400});

  await dbExec(
    `UPDATE packages SET
      name = COALESCE(?, name),
      tagline = COALESCE(?, tagline),
      monthly_price = COALESCE(?, monthly_price),
      currency = COALESCE(?, currency),
      billing_frequency = COALESCE(?, billing_frequency),
      deposit_percent = COALESCE(?, deposit_percent),
      second_payment_days = COALESCE(?, second_payment_days),
      duration_months = COALESCE(?, duration_months),
      social_posts_count = COALESCE(?, social_posts_count),
      services_json = COALESCE(?, services_json),
      deliverables_json = COALESCE(?, deliverables_json),
      terms_summary = COALESCE(?, terms_summary),
      is_featured = COALESCE(?, is_featured),
      is_published = COALESCE(?, is_published)
     WHERE id = ?`,
    [
      body.name ?? null,
      body.tagline ?? null,
      body.monthly_price !== undefined ? Number(body.monthly_price) : null,
      body.currency ?? null,
      body.billing_frequency ?? null,
      body.deposit_percent !== undefined ? Number(body.deposit_percent) : null,
      body.second_payment_days !== undefined ? Number(body.second_payment_days) : null,
      body.duration_months !== undefined ? Number(body.duration_months) : null,
      body.social_posts_count !== undefined ? Number(body.social_posts_count) : null,
      body.services ? JSON.stringify(body.services) : null,
      body.deliverables ? JSON.stringify(body.deliverables) : null,
      body.terms_summary ?? null,
      body.is_featured !== undefined ? (body.is_featured ? 1 : 0) : null,
      body.is_published !== undefined ? (body.is_published ? 1 : 0) : null,
      body.id,
    ]
  );

  return NextResponse.json({ok: true});
}

export async function DELETE(req: NextRequest) {
  const authResult = await requireAuth(req, ADMIN_ROLES);
  if (authResult.error) return authResult.error;
  const id = req.nextUrl.searchParams.get('id');
  if (!id) return NextResponse.json({error: 'Package id required.'}, {status: 400});
  await dbExec('DELETE FROM packages WHERE id = ?', [id]);
  return NextResponse.json({ok: true});
}

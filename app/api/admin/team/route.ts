import {NextRequest, NextResponse} from 'next/server';
import {z} from 'zod';
import {ADMIN_ROLES, logAudit, requireAuth} from '@/lib/auth';
import {dbExec, dbGet} from '@/lib/db';
import {generateId, hashPassword} from '@/lib/crypto';

const STAFF_ROLES = [
  'super_admin',
  'admin',
  'project_manager',
  'seo_manager',
  'social_media_manager',
  'graphic_designer',
  'web_developer',
  'accountant',
  'support_agent',
] as const;

const createStaffSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().email(),
  password: z.string().min(8),
  role: z.enum(STAFF_ROLES),
});

export async function POST(req: NextRequest) {
  const authResult = await requireAuth(req, ['super_admin', 'admin']);
  if (authResult.error) return authResult.error;

  const raw = await req.json();
  const parsed = createStaffSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({error: 'Valid name, email, 8+ char password, and role required.'}, {status: 400});
  }

  const email = parsed.data.email.toLowerCase();
  const existing = await dbGet<{id: string}>('SELECT id FROM users WHERE email = ?', [email]);
  if (existing) {
    return NextResponse.json({error: 'A user with this email already exists.'}, {status: 409});
  }

  const id = generateId('emp');
  const now = new Date().toISOString();
  await dbExec(
    `INSERT INTO users (id, email, password_hash, full_name, role, status, email_verified, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, 'active', 1, ?, ?)`,
    [id, email, hashPassword(parsed.data.password), parsed.data.fullName, parsed.data.role, now, now]
  );

  await logAudit({
    actorId: authResult.ctx.user.id,
    actorEmail: authResult.ctx.user.email,
    action: 'team.member_created',
    targetType: 'user',
    targetId: id,
    details: {role: parsed.data.role},
  });

  return NextResponse.json({ok: true, id});
}

export async function PATCH(req: NextRequest) {
  const authResult = await requireAuth(req, ADMIN_ROLES);
  if (authResult.error) return authResult.error;

  if (!['super_admin', 'admin'].includes(authResult.ctx.user.role)) {
    return NextResponse.json({error: 'Only Admin or Super Admin can modify team roles.'}, {status: 403});
  }

  const {id, role, status} = await req.json();
  if (!id) return NextResponse.json({error: 'User ID required.'}, {status: 400});

  await dbExec(
    'UPDATE users SET role = COALESCE(?, role), status = COALESCE(?, status), updated_at = ? WHERE id = ?',
    [role || null, status || null, new Date().toISOString(), id]
  );
  return NextResponse.json({ok: true});
}

import {NextRequest, NextResponse} from 'next/server';
import {dbExec, dbGet} from './db';
import {generateId, verifySessionToken} from './crypto';

export const ADMIN_ROLES = [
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

export type UserRole = (typeof ADMIN_ROLES)[number] | 'client';

export interface AuthUser {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  status: string;
  email_verified: number;
}

export interface AuthClientProfile {
  id: string;
  user_id: string;
  business_name: string;
  full_name: string;
  email: string;
  whatsapp: string;
  assigned_pm_id: string | null;
  status: string;
}

export interface AuthContext {
  user: AuthUser;
  client: AuthClientProfile | null;
}

export async function hasSuperAdmin(): Promise<boolean> {
  const row = await dbGet<{cnt: number}>(
    "SELECT COUNT(*) as cnt FROM users WHERE role = 'super_admin'"
  );
  return Number(row?.cnt ?? 0) > 0;
}

export async function authenticateRequest(req: NextRequest): Promise<AuthContext | null> {
  const header = req.headers.get('authorization');
  if (!header || !header.startsWith('Bearer ')) {
    return null;
  }
  const token = header.slice('Bearer '.length).trim();
  const payload = verifySessionToken(token);
  if (!payload) return null;

  const user = await dbGet<AuthUser>(
    'SELECT id, email, full_name, role, status, email_verified FROM users WHERE id = ?',
    [payload.uid]
  );
  if (!user || user.status !== 'active') {
    return null;
  }

  let client: AuthClientProfile | null = null;
  if (user.role === 'client') {
    client = await dbGet<AuthClientProfile>(
      'SELECT id, user_id, business_name, full_name, email, whatsapp, assigned_pm_id, status FROM clients WHERE user_id = ?',
      [user.id]
    );
  }
  return {user, client};
}

export async function requireAuth(
  req: NextRequest,
  allowedRoles?: readonly string[]
): Promise<{ctx: AuthContext; error?: never} | {ctx?: never; error: NextResponse}> {
  const ctx = await authenticateRequest(req);
  if (!ctx) {
    return {error: NextResponse.json({error: 'Authentication required.'}, {status: 401})};
  }
  if (allowedRoles && !allowedRoles.includes(ctx.user.role)) {
    return {
      error: NextResponse.json(
        {error: 'Insufficient permissions for this resource.'},
        {status: 403}
      ),
    };
  }
  return {ctx};
}

export function isStaffRole(role: string): boolean {
  return (ADMIN_ROLES as readonly string[]).includes(role);
}

export function getClientIp(req: NextRequest): string {
  const fwd = req.headers.get('x-forwarded-for');
  if (fwd) return fwd.split(',')[0].trim();
  return req.headers.get('x-real-ip') || '127.0.0.1';
}

export async function logAudit(params: {
  actorId: string;
  actorEmail: string;
  action: string;
  targetType: string;
  targetId: string;
  details?: Record<string, unknown>;
  ipAddress?: string;
}): Promise<void> {
  await dbExec(
    `INSERT INTO audit_logs (id, actor_id, actor_email, action, target_type, target_id, details_json, ip_address, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      generateId('aud'),
      params.actorId,
      params.actorEmail,
      params.action,
      params.targetType,
      params.targetId,
      JSON.stringify(params.details || {}),
      params.ipAddress || 'unknown',
      new Date().toISOString(),
    ]
  );
}

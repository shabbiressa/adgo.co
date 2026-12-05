import {NextRequest, NextResponse} from 'next/server';
import {z} from 'zod';
import {dbExec, dbGet} from '@/lib/db';
import {generateId, hashPassword, signSessionToken} from '@/lib/crypto';
import {getClientIp, hasSuperAdmin, logAudit} from '@/lib/auth';

const claimSchema = z.object({
  email: z.string().trim().email(),
  fullName: z.string().trim().min(2).max(120),
  password: z.string().min(8).max(128),
  passcode: z.string().optional(),
});

export async function GET() {
  const claimed = await hasSuperAdmin();
  return NextResponse.json({
    claimed,
    envPasscodeConfigured: Boolean(process.env.ADMIN_PASSCODE),
  });
}

export async function POST(req: NextRequest) {
  try {
    const claimed = await hasSuperAdmin();
    if (claimed) {
      return NextResponse.json(
        {error: 'Super Admin has already been claimed. Please sign in normally.'},
        {status: 409}
      );
    }

    const body = await req.json();
    const parsed = claimSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {error: 'Valid email, full name, and password (8+ chars) are required.'},
        {status: 400}
      );
    }

    if (process.env.ADMIN_PASSCODE && parsed.data.passcode !== process.env.ADMIN_PASSCODE) {
      return NextResponse.json({error: 'Invalid ADMIN_PASSCODE.'}, {status: 403});
    }

    const email = parsed.data.email.toLowerCase();
    const existingUser = await dbGet<{id: string}>('SELECT id FROM users WHERE email = ?', [email]);
    const now = new Date().toISOString();
    const passwordHash = hashPassword(parsed.data.password);
    const userId = existingUser?.id || generateId('adm');

    if (existingUser) {
      await dbExec(
        `UPDATE users SET password_hash = ?, full_name = ?, role = 'super_admin', status = 'active', email_verified = 1, updated_at = ? WHERE id = ?`,
        [passwordHash, parsed.data.fullName, now, userId]
      );
    } else {
      await dbExec(
        `INSERT INTO users (id, email, password_hash, full_name, role, status, email_verified, created_at, updated_at)
         VALUES (?, ?, ?, ?, 'super_admin', 'active', 1, ?, ?)`,
        [userId, email, passwordHash, parsed.data.fullName, now, now]
      );
    }

    await logAudit({
      actorId: userId,
      actorEmail: email,
      action: 'admin.claimed',
      targetType: 'user',
      targetId: userId,
      ipAddress: getClientIp(req),
    });

    const token = signSessionToken({uid: userId, role: 'super_admin', email});
    return NextResponse.json({
      token,
      user: {
        id: userId,
        email,
        full_name: parsed.data.fullName,
        role: 'super_admin',
        email_verified: 1,
      },
    });
  } catch (err) {
    console.error('Admin claim error:', err);
    return NextResponse.json({error: 'Failed to claim Super Admin account.'}, {status: 500});
  }
}

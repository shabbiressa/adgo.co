import {NextRequest, NextResponse} from 'next/server';
import {z} from 'zod';
import {dbExec, dbGet} from '@/lib/db';
import {generateId, hashPassword, signSessionToken} from '@/lib/crypto';
import {getClientIp, logAudit} from '@/lib/auth';

const registerSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(255),
  password: z.string().min(8).max(128),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {error: 'Valid full name, email, and password (8+ chars) are required.'},
        {status: 400}
      );
    }

    const email = parsed.data.email.toLowerCase();
    const existing = await dbGet<{id: string}>('SELECT id FROM users WHERE email = ?', [email]);
    if (existing) {
      return NextResponse.json({error: 'An account with this email already exists.'}, {status: 409});
    }

    const userId = generateId('usr');
    const verificationToken = generateId('vrf');
    const now = new Date().toISOString();
    const passwordHash = hashPassword(parsed.data.password);

    await dbExec(
      `INSERT INTO users (id, email, password_hash, full_name, role, status, email_verified, verification_token, created_at, updated_at)
       VALUES (?, ?, ?, ?, 'client', 'active', 0, ?, ?, ?)`,
      [userId, email, passwordHash, parsed.data.fullName, verificationToken, now, now]
    );

    await logAudit({
      actorId: userId,
      actorEmail: email,
      action: 'user.registered',
      targetType: 'user',
      targetId: userId,
      ipAddress: getClientIp(req),
    });

    const token = signSessionToken({uid: userId, role: 'client', email});

    return NextResponse.json({
      token,
      user: {
        id: userId,
        email,
        full_name: parsed.data.fullName,
        role: 'client',
        email_verified: 0,
      },
      verificationToken,
      message: 'Account created. Please verify your email before finalizing onboarding.',
    });
  } catch (err) {
    console.error('Register error:', err);
    return NextResponse.json({error: 'Registration failed.'}, {status: 500});
  }
}

import {NextRequest, NextResponse} from 'next/server';
import {z} from 'zod';
import {dbGet} from '@/lib/db';
import {signSessionToken, verifyPassword} from '@/lib/crypto';
import {getClientIp, logAudit} from '@/lib/auth';

const loginSchema = z.object({
  email: z.string().trim().min(2).max(200),
  password: z.string().min(1),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({error: 'Username or email and password are required.'}, {status: 400});
    }

    const email = parsed.data.email.toLowerCase();
    const user = await dbGet<{
      id: string;
      email: string;
      password_hash: string;
      full_name: string;
      role: string;
      status: string;
      email_verified: number;
    }>('SELECT * FROM users WHERE email = ?', [email]);

    if (!user || !verifyPassword(parsed.data.password, user.password_hash)) {
      return NextResponse.json({error: 'Invalid email or password.'}, {status: 401});
    }

    if (user.status !== 'active') {
      return NextResponse.json(
        {error: `Account is currently ${user.status}. Please contact support.`},
        {status: 403}
      );
    }

    const client =
      user.role === 'client'
        ? await dbGet('SELECT * FROM clients WHERE user_id = ?', [user.id])
        : null;

    const token = signSessionToken({uid: user.id, role: user.role, email: user.email});

    await logAudit({
      actorId: user.id,
      actorEmail: user.email,
      action: 'user.login',
      targetType: 'user',
      targetId: user.id,
      ipAddress: getClientIp(req),
    });

    return NextResponse.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        full_name: user.full_name,
        role: user.role,
        email_verified: user.email_verified,
      },
      client,
    });
  } catch (err) {
    console.error('Login error:', err);
    return NextResponse.json({error: 'Sign-in failed.'}, {status: 500});
  }
}

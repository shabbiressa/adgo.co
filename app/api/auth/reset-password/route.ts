import {NextRequest, NextResponse} from 'next/server';
import {z} from 'zod';
import {dbExec, dbGet} from '@/lib/db';
import {generateId, hashPassword} from '@/lib/crypto';

export async function POST(req: NextRequest) {
  try {
    const {email} = await req.json();
    if (!email || typeof email !== 'string') {
      return NextResponse.json({error: 'Email is required.'}, {status: 400});
    }
    const normalized = email.trim().toLowerCase();
    const user = await dbGet<{id: string}>('SELECT id FROM users WHERE email = ?', [normalized]);
    if (!user) {
      return NextResponse.json({
        message: 'If an account exists for that email, a reset code has been generated.',
      });
    }
    const resetToken = generateId('rst');
    const expires = Date.now() + 30 * 60 * 1000;
    await dbExec('UPDATE users SET reset_token = ?, reset_expires = ? WHERE id = ?', [
      resetToken,
      expires,
      user.id,
    ]);
    return NextResponse.json({
      message: 'Password reset token generated. Enter the token below to set a new password.',
      resetTokenPreview: resetToken,
    });
  } catch {
    return NextResponse.json({error: 'Failed to process password reset.'}, {status: 500});
  }
}

const confirmSchema = z.object({
  token: z.string().min(4),
  newPassword: z.string().min(8).max(128),
});

export async function PUT(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = confirmSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({error: 'Token and 8+ character password required.'}, {status: 400});
    }
    const user = await dbGet<{id: string; reset_expires: number | null}>(
      'SELECT id, reset_expires FROM users WHERE reset_token = ?',
      [parsed.data.token]
    );
    if (!user || !user.reset_expires || Date.now() > Number(user.reset_expires)) {
      return NextResponse.json({error: 'Reset token is invalid or expired.'}, {status: 400});
    }
    await dbExec(
      'UPDATE users SET password_hash = ?, reset_token = NULL, reset_expires = NULL, updated_at = ? WHERE id = ?',
      [hashPassword(parsed.data.newPassword), new Date().toISOString(), user.id]
    );
    return NextResponse.json({message: 'Password updated successfully. You may now sign in.'});
  } catch {
    return NextResponse.json({error: 'Failed to update password.'}, {status: 500});
  }
}

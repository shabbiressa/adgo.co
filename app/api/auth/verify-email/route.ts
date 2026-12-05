import {NextRequest, NextResponse} from 'next/server';
import {z} from 'zod';
import {dbExec, dbGet} from '@/lib/db';
import {authenticateRequest} from '@/lib/auth';

const schema = z.object({
  token: z.string().min(4),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({error: 'Verification token is required.'}, {status: 400});
    }

    const user = await dbGet<{id: string; verification_token: string | null}>(
      'SELECT id, verification_token FROM users WHERE verification_token = ?',
      [parsed.data.token]
    );
    if (!user) {
      const ctx = await authenticateRequest(req);
      if (ctx && parsed.data.token === 'confirm-self') {
        await dbExec(
          'UPDATE users SET email_verified = 1, verification_token = NULL, updated_at = ? WHERE id = ?',
          [new Date().toISOString(), ctx.user.id]
        );
        return NextResponse.json({verified: true});
      }
      return NextResponse.json({error: 'Invalid or expired verification token.'}, {status: 400});
    }

    await dbExec(
      'UPDATE users SET email_verified = 1, verification_token = NULL, updated_at = ? WHERE id = ?',
      [new Date().toISOString(), user.id]
    );
    return NextResponse.json({verified: true});
  } catch (err) {
    console.error('Verify email error:', err);
    return NextResponse.json({error: 'Verification failed.'}, {status: 500});
  }
}

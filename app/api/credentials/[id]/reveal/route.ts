import {NextRequest, NextResponse} from 'next/server';
import {getClientIp, isStaffRole, logAudit, requireAuth} from '@/lib/auth';
import {dbGet} from '@/lib/db';
import {decryptSecret} from '@/lib/crypto';

export async function POST(
  req: NextRequest,
  context: {params: Promise<{id: string}>}
) {
  const authResult = await requireAuth(req);
  if (authResult.error) return authResult.error;

  const {id} = await context.params;
  const {user, client} = authResult.ctx;

  const cred = await dbGet<{
    id: string;
    client_id: string;
    label: string;
    encrypted_secret: string;
    iv: string;
    auth_tag: string;
  }>('SELECT * FROM credentials WHERE id = ?', [id]);

  if (!cred) {
    return NextResponse.json({error: 'Credential not found.'}, {status: 404});
  }

  const authorized = isStaffRole(user.role) || (client && client.id === cred.client_id);
  if (!authorized) {
    return NextResponse.json({error: 'Unauthorized access to credential.'}, {status: 403});
  }

  try {
    const secret = decryptSecret(cred.encrypted_secret, cred.iv, cred.auth_tag);
    await logAudit({
      actorId: user.id,
      actorEmail: user.email,
      action: 'credential.revealed',
      targetType: 'credential',
      targetId: cred.id,
      details: {label: cred.label},
      ipAddress: getClientIp(req),
    });

    return NextResponse.json({secret});
  } catch (err) {
    console.error('Decrypt credential error:', err);
    return NextResponse.json({error: 'Failed to decrypt credential.'}, {status: 500});
  }
}

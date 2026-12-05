import {NextRequest, NextResponse} from 'next/server';
import {z} from 'zod';
import {ADMIN_ROLES, getClientIp, isStaffRole, logAudit, requireAuth} from '@/lib/auth';
import {dbExec, dbGet, dbQuery} from '@/lib/db';
import {encryptSecret, generateId} from '@/lib/crypto';

export async function GET(req: NextRequest) {
  const authResult = await requireAuth(req);
  if (authResult.error) return authResult.error;

  const {user, client} = authResult.ctx;
  const requestedClientId = req.nextUrl.searchParams.get('clientId');

  let targetClientId = client?.id || '';
  if (isStaffRole(user.role)) {
    targetClientId = requestedClientId || '';
  }

  const rows = targetClientId
    ? await dbQuery(
        `SELECT id, client_id, label, category, login_url, username, provider, renewal_date, notes, updated_by, updated_at
         FROM credentials WHERE client_id = ? ORDER BY updated_at DESC`,
        [targetClientId]
      )
    : isStaffRole(user.role)
      ? await dbQuery(
          `SELECT c.id, c.client_id, cl.business_name, c.label, c.category, c.login_url, c.username, c.provider, c.renewal_date, c.notes, c.updated_by, c.updated_at
           FROM credentials c LEFT JOIN clients cl ON cl.id = c.client_id ORDER BY c.updated_at DESC LIMIT 200`
        )
      : [];

  return NextResponse.json({credentials: rows});
}

const createCredSchema = z.object({
  clientId: z.string().min(2).optional(),
  label: z.string().trim().min(2).max(160),
  category: z.string().trim().min(2).max(64),
  loginUrl: z.string().trim().max(255).optional(),
  username: z.string().trim().max(255).optional(),
  provider: z.string().trim().max(120).optional(),
  renewalDate: z.string().trim().max(40).optional(),
  secret: z.string().min(1).max(2000),
  notes: z.string().trim().max(1000).optional(),
});

export async function POST(req: NextRequest) {
  const authResult = await requireAuth(req);
  if (authResult.error) return authResult.error;

  const {user, client} = authResult.ctx;
  try {
    const body = await req.json();
    const parsed = createCredSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({error: 'Valid label, category, and secret are required.'}, {status: 400});
    }

    let targetClientId = client?.id;
    if (isStaffRole(user.role)) {
      targetClientId = parsed.data.clientId || targetClientId;
    }
    if (!targetClientId) {
      return NextResponse.json({error: 'Target client ID is required.'}, {status: 400});
    }

    const {ciphertext, iv, authTag} = encryptSecret(parsed.data.secret);
    const credId = generateId('crd');
    const now = new Date().toISOString();

    await dbExec(
      `INSERT INTO credentials (
        id, client_id, label, category, login_url, username, provider, renewal_date,
        encrypted_secret, iv, auth_tag, notes, updated_by, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        credId,
        targetClientId,
        parsed.data.label,
        parsed.data.category,
        parsed.data.loginUrl || '',
        parsed.data.username || '',
        parsed.data.provider || '',
        parsed.data.renewalDate || '',
        ciphertext,
        iv,
        authTag,
        parsed.data.notes || '',
        user.email,
        now,
      ]
    );

    await logAudit({
      actorId: user.id,
      actorEmail: user.email,
      action: 'credential.stored',
      targetType: 'credential',
      targetId: credId,
      details: {clientId: targetClientId, category: parsed.data.category},
      ipAddress: getClientIp(req),
    });

    return NextResponse.json({ok: true, id: credId});
  } catch (err) {
    console.error('Store credential error:', err);
    return NextResponse.json({error: 'Failed to encrypt and store credential.'}, {status: 500});
  }
}

export async function DELETE(req: NextRequest) {
  const authResult = await requireAuth(req, ADMIN_ROLES);
  if (authResult.error) return authResult.error;

  const id = req.nextUrl.searchParams.get('id');
  if (!id) return NextResponse.json({error: 'Credential ID required.'}, {status: 400});

  const existing = await dbGet<{id: string}>('SELECT id FROM credentials WHERE id = ?', [id]);
  if (!existing) return NextResponse.json({error: 'Credential not found.'}, {status: 404});

  await dbExec('DELETE FROM credentials WHERE id = ?', [id]);
  await logAudit({
    actorId: authResult.ctx.user.id,
    actorEmail: authResult.ctx.user.email,
    action: 'credential.revoked',
    targetType: 'credential',
    targetId: id,
    ipAddress: getClientIp(req),
  });

  return NextResponse.json({ok: true});
}

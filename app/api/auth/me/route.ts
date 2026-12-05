import {NextRequest, NextResponse} from 'next/server';
import {authenticateRequest} from '@/lib/auth';
import {dbGet, getDatabaseEngine} from '@/lib/db';

export async function GET(req: NextRequest) {
  const ctx = await authenticateRequest(req);
  if (!ctx) {
    return NextResponse.json({user: null, client: null, databaseEngine: getDatabaseEngine()});
  }
  const unreadRow = await dbGet<{cnt: number}>(
    'SELECT COUNT(*) as cnt FROM notifications WHERE user_id = ? AND is_read = 0',
    [ctx.user.id]
  );
  return NextResponse.json({
    user: ctx.user,
    client: ctx.client,
    unreadNotifications: Number(unreadRow?.cnt ?? 0),
    databaseEngine: getDatabaseEngine(),
  });
}

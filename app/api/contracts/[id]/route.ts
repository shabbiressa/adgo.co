import {NextRequest, NextResponse} from 'next/server';
import {isStaffRole, requireAuth} from '@/lib/auth';
import {dbGet} from '@/lib/db';

export async function GET(
  req: NextRequest,
  context: {params: Promise<{id: string}>}
) {
  const authResult = await requireAuth(req);
  if (authResult.error) return authResult.error;

  const {id} = await context.params;
  const {user, client} = authResult.ctx;

  const contract = await dbGet<{
    id: string;
    contract_number: string;
    client_id: string;
    package_name: string;
    monthly_price: number;
    currency: string;
    payment_terms: string;
    deliverables_json: string;
    start_date: string;
    body_text: string;
    signer_name: string;
    signature_data_url: string;
    signed_at: string;
    signer_ip: string;
    status: string;
    version: number;
  }>('SELECT * FROM contracts WHERE id = ?', [id]);

  if (!contract) {
    return NextResponse.json({error: 'Contract not found.'}, {status: 404});
  }

  const allowed = isStaffRole(user.role) || (client && client.id === contract.client_id);
  if (!allowed) {
    return NextResponse.json({error: 'Forbidden'}, {status: 403});
  }

  return NextResponse.json({contract});
}

import {NextRequest, NextResponse} from 'next/server';
import {z} from 'zod';
import {ADMIN_ROLES, getClientIp, logAudit, requireAuth} from '@/lib/auth';
import {dbExec, dbGet, dbInsertIgnore, dbTransaction} from '@/lib/db';
import {generateId, generateShortCode, hashPassword} from '@/lib/crypto';
import {runOnboardingWorkflow} from '@/lib/workflows';

const createClientSchema = z.object({
  fullName: z.string().trim().min(2),
  email: z.string().trim().email(),
  password: z.string().min(8),
  whatsapp: z.string().trim().min(6),
  country: z.string().trim().min(2).default('Pakistan'),
  city: z.string().trim().min(2).default('Islamabad'),
  address: z.string().trim().min(2).default('Islamabad'),
  businessName: z.string().trim().min(2),
  businessCategory: z.string().trim().min(2).default('Business Services'),
  packageId: z.string().optional(),
});

export async function POST(req: NextRequest) {
  const authResult = await requireAuth(req, ADMIN_ROLES);
  if (authResult.error) return authResult.error;

  try {
    const body = await req.json();
    const parsed = createClientSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({error: 'Valid client details and 8+ char password are required.'}, {status: 400});
    }

    const email = parsed.data.email.toLowerCase();
    const exists = await dbGet<{id: string}>('SELECT id FROM users WHERE email = ?', [email]);
    if (exists) {
      return NextResponse.json({error: 'A user with this email already exists.'}, {status: 409});
    }

    const userId = generateId('usr');
    const now = new Date().toISOString();
    await dbExec(
      `INSERT INTO users (id, email, password_hash, full_name, role, status, email_verified, created_at, updated_at)
       VALUES (?, ?, ?, ?, 'client', 'active', 1, ?, ?)`,
      [userId, email, hashPassword(parsed.data.password), parsed.data.fullName, now, now]
    );

    let result: Record<string, unknown> = {userId};
    if (parsed.data.packageId) {
      result = await runOnboardingWorkflow({
        userId,
        userEmail: email,
        fullName: parsed.data.fullName,
        whatsapp: parsed.data.whatsapp,
        country: parsed.data.country,
        city: parsed.data.city,
        address: parsed.data.address,
        businessName: parsed.data.businessName,
        businessCategory: parsed.data.businessCategory,
        packageId: parsed.data.packageId,
        startDate: now.slice(0, 10),
        signerName: `Admin Onboarded (${authResult.ctx.user.full_name})`,
        signatureDataUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
        signerIp: getClientIp(req),
      });
    } else {
      const clientId = generateId('cli');
      await dbExec(
        `INSERT INTO clients (id, user_id, full_name, email, whatsapp, country, city, address, business_name, business_category, status, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?)`,
        [
          clientId,
          userId,
          parsed.data.fullName,
          email,
          parsed.data.whatsapp,
          parsed.data.country,
          parsed.data.city,
          parsed.data.address,
          parsed.data.businessName,
          parsed.data.businessCategory,
          now,
        ]
      );
      result = {userId, clientId};
    }

    await logAudit({
      actorId: authResult.ctx.user.id,
      actorEmail: authResult.ctx.user.email,
      action: 'admin.client_created',
      targetType: 'user',
      targetId: userId,
    });

    return NextResponse.json({ok: true, ...result});
  } catch (err) {
    console.error('Admin create client error:', err);
    return NextResponse.json({error: 'Failed to create client account.'}, {status: 500});
  }
}

export async function PATCH(req: NextRequest) {
  const authResult = await requireAuth(req, ADMIN_ROLES);
  if (authResult.error) return authResult.error;

  const body = await req.json();
  const {action} = body;

  if (action === 'update_client') {
    const {clientId, status, assignedPmId, fullName, businessName, whatsapp, city, country} = body;
    if (!clientId) return NextResponse.json({error: 'clientId required.'}, {status: 400});

    const cli = await dbGet<{user_id: string}>('SELECT user_id FROM clients WHERE id = ?', [clientId]);
    if (!cli) return NextResponse.json({error: 'Client not found.'}, {status: 404});

    await dbTransaction(async (tx) => {
      await tx.exec(
        `UPDATE clients SET
          status = COALESCE(?, status),
          assigned_pm_id = ?,
          full_name = COALESCE(?, full_name),
          business_name = COALESCE(?, business_name),
          whatsapp = COALESCE(?, whatsapp),
          city = COALESCE(?, city),
          country = COALESCE(?, country)
         WHERE id = ?`,
        [status || null, assignedPmId || null, fullName || null, businessName || null, whatsapp || null, city || null, country || null, clientId]
      );
      if (status === 'suspended' || status === 'active' || status === 'archived') {
        const userStatus = status === 'active' ? 'active' : 'suspended';
        await tx.exec('UPDATE users SET status = ?, updated_at = ? WHERE id = ?', [
          userStatus,
          new Date().toISOString(),
          cli.user_id,
        ]);
      }
    });

    return NextResponse.json({ok: true});
  }

  if (action === 'create_invoice') {
    const {clientId, packageName, billingPeriod, installmentLabel, totalAmount, currency, dueDate, notes} = body;
    if (!clientId || !totalAmount || !dueDate) {
      return NextResponse.json({error: 'clientId, totalAmount, and dueDate required.'}, {status: 400});
    }
    const invId = generateId('inv');
    const invNum = generateShortCode('INV');
    const now = new Date().toISOString();
    await dbExec(
      `INSERT INTO invoices (id, invoice_number, client_id, subscription_id, package_name, billing_period, installment_label, total_amount, paid_amount, currency, due_date, status, notes, idempotency_key, created_at)
       VALUES (?, ?, ?, 'manual', ?, ?, ?, ?, 0, ?, ?, 'upcoming', ?, ?, ?)`,
      [
        invId,
        invNum,
        clientId,
        packageName || 'Custom Agency Billing',
        billingPeriod || now.slice(0, 7),
        installmentLabel || 'Custom Invoice',
        Number(totalAmount),
        currency || 'PKR',
        dueDate,
        notes || '',
        `manual_inv_${invId}`,
        now,
      ]
    );
    const cli = await dbGet<{user_id: string}>('SELECT user_id FROM clients WHERE id = ?', [clientId]);
    if (cli) {
      await dbInsertIgnore(
        `notifications (id, user_id, client_id, type, title, body, link_url, is_read, idempotency_key, created_at)
         VALUES (?, ?, ?, 'new_invoice', ?, ?, '/client/dashboard?tab=payments', 0, ?, ?)`,
        [
          generateId('ntf'),
          cli.user_id,
          clientId,
          `New Invoice ${invNum}`,
          `Invoice for ${currency || 'PKR'} ${Number(totalAmount).toLocaleString()} due on ${dueDate}.`,
          `inv_ntf_${invId}`,
          now,
        ]
      );
    }
    return NextResponse.json({ok: true, invoiceNumber: invNum});
  }

  if (action === 'record_direct_payment') {
    const {invoiceId, amount, method, transactionRef} = body;
    const inv = await dbGet<{
      id: string;
      client_id: string;
      total_amount: number;
      paid_amount: number;
      currency: string;
    }>('SELECT * FROM invoices WHERE id = ?', [invoiceId]);
    if (!inv) return NextResponse.json({error: 'Invoice not found.'}, {status: 404});
    const now = new Date().toISOString();
    const payId = generateId('pay');
    const rcpt = generateShortCode('RCPT');

    await dbTransaction(async (tx) => {
      await tx.exec(
        `INSERT INTO payments (id, invoice_id, client_id, amount, currency, method, transaction_ref, status, verified_by, verified_at, receipt_number, submitted_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'verified', ?, ?, ?, ?)`,
        [
          payId,
          inv.id,
          inv.client_id,
          Number(amount),
          inv.currency,
          method || 'cash',
          transactionRef || rcpt,
          authResult.ctx.user.id,
          now,
          rcpt,
          now,
        ]
      );
      const newPaid = Number(inv.paid_amount) + Number(amount);
      const nextStatus = newPaid >= Number(inv.total_amount) ? 'paid' : 'due_soon';
      await tx.exec('UPDATE invoices SET paid_amount = ?, status = ? WHERE id = ?', [
        newPaid,
        nextStatus,
        inv.id,
      ]);
    });
    return NextResponse.json({ok: true, receiptNumber: rcpt});
  }

  return NextResponse.json({error: 'Unknown action.'}, {status: 400});
}

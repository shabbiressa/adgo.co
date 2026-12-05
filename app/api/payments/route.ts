import {NextRequest, NextResponse} from 'next/server';
import {z} from 'zod';
import {ADMIN_ROLES, getClientIp, isStaffRole, logAudit, requireAuth} from '@/lib/auth';
import {dbExec, dbGet, dbInsertIgnore, dbTransaction} from '@/lib/db';
import {generateId, generateShortCode} from '@/lib/crypto';

const submitPaymentSchema = z.object({
  invoiceId: z.string().min(3),
  amount: z.number().positive(),
  method: z.enum(['bank_transfer', 'jazzcash', 'easypaisa', 'online_gateway', 'cash']),
  transactionRef: z.string().trim().min(3).max(120),
  proofDataUrl: z.string().max(3000000).optional(),
  proofFilename: z.string().max(255).optional(),
});

export async function POST(req: NextRequest) {
  const authResult = await requireAuth(req);
  if (authResult.error) return authResult.error;

  const {user, client} = authResult.ctx;
  if (!client) {
    return NextResponse.json({error: 'Complete onboarding before submitting payments.'}, {status: 400});
  }

  try {
    const body = await req.json();
    const parsed = submitPaymentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {error: 'Valid invoice, amount, payment method, and transaction reference are required.'},
        {status: 400}
      );
    }

    const invoice = await dbGet<{
      id: string;
      invoice_number: string;
      client_id: string;
      total_amount: number;
      paid_amount: number;
      currency: string;
      status: string;
    }>('SELECT * FROM invoices WHERE id = ? AND client_id = ?', [parsed.data.invoiceId, client.id]);

    if (!invoice) {
      return NextResponse.json({error: 'Invoice not found for your account.'}, {status: 404});
    }

    const paymentId = generateId('pay');
    const now = new Date().toISOString();

    await dbTransaction(async (tx) => {
      await tx.exec(
        `INSERT INTO payments (
          id, invoice_id, client_id, amount, currency, method, transaction_ref,
          proof_data_url, proof_filename, status, submitted_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending_verification', ?)`,
        [
          paymentId,
          invoice.id,
          client.id,
          parsed.data.amount,
          invoice.currency,
          parsed.data.method,
          parsed.data.transactionRef,
          parsed.data.proofDataUrl || '',
          parsed.data.proofFilename || '',
          now,
        ]
      );

      // Never mark manual payment as paid before admin verification
      await tx.exec("UPDATE invoices SET status = 'pending_verification' WHERE id = ?", [invoice.id]);
    });

    await logAudit({
      actorId: user.id,
      actorEmail: user.email,
      action: 'payment.submitted',
      targetType: 'payment',
      targetId: paymentId,
      details: {invoiceNumber: invoice.invoice_number, amount: parsed.data.amount, method: parsed.data.method},
      ipAddress: getClientIp(req),
    });

    return NextResponse.json({
      ok: true,
      paymentId,
      message: 'Payment proof submitted and queued for finance verification.',
    });
  } catch (err) {
    console.error('Submit payment error:', err);
    return NextResponse.json({error: 'Failed to submit payment proof.'}, {status: 500});
  }
}

const verifySchema = z.object({
  paymentId: z.string().min(3),
  action: z.enum(['verify', 'reject']),
  rejectionReason: z.string().max(500).optional(),
});

export async function PATCH(req: NextRequest) {
  const authResult = await requireAuth(req, ADMIN_ROLES);
  if (authResult.error) return authResult.error;
  if (!isStaffRole(authResult.ctx.user.role)) {
    return NextResponse.json({error: 'Forbidden'}, {status: 403});
  }

  try {
    const body = await req.json();
    const parsed = verifySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({error: 'Invalid verification request.'}, {status: 400});
    }

    const payment = await dbGet<{
      id: string;
      invoice_id: string;
      client_id: string;
      amount: number;
      currency: string;
      status: string;
      receipt_number: string | null;
    }>('SELECT * FROM payments WHERE id = ?', [parsed.data.paymentId]);

    if (!payment) {
      return NextResponse.json({error: 'Payment record not found.'}, {status: 404});
    }
    if (payment.status === 'verified') {
      return NextResponse.json({error: 'Payment already verified.'}, {status: 409});
    }

    const now = new Date().toISOString();
    const invoice = await dbGet<{
      id: string;
      invoice_number: string;
      subscription_id: string;
      total_amount: number;
      paid_amount: number;
    }>('SELECT * FROM invoices WHERE id = ?', [payment.invoice_id]);

    const cli = await dbGet<{user_id: string; business_name: string}>(
      'SELECT user_id, business_name FROM clients WHERE id = ?',
      [payment.client_id]
    );

    if (parsed.data.action === 'reject') {
      await dbTransaction(async (tx) => {
        await tx.exec(
          "UPDATE payments SET status = 'rejected', verified_by = ?, verified_at = ?, rejection_reason = ? WHERE id = ?",
          [authResult.ctx.user.id, now, parsed.data.rejectionReason || 'Verification rejected.', payment.id]
        );
        if (invoice) {
          await tx.exec("UPDATE invoices SET status = 'due_today' WHERE id = ?", [invoice.id]);
        }
      });

      if (cli) {
        await dbInsertIgnore(
          `notifications (id, user_id, client_id, type, title, body, link_url, is_read, idempotency_key, created_at)
           VALUES (?, ?, ?, 'payment_reminder', ?, ?, '/client/dashboard?tab=payments', 0, ?, ?)`,
          [
            generateId('ntf'),
            cli.user_id,
            payment.client_id,
            'Payment Verification Update',
            `Payment submission could not be verified: ${parsed.data.rejectionReason || 'Please re-upload proof.'}`,
            `pay_rej_${payment.id}`,
            now,
          ]
        );
      }

      await logAudit({
        actorId: authResult.ctx.user.id,
        actorEmail: authResult.ctx.user.email,
        action: 'payment.rejected',
        targetType: 'payment',
        targetId: payment.id,
        ipAddress: getClientIp(req),
      });

      return NextResponse.json({ok: true, status: 'rejected'});
    }

    const receiptNumber = payment.receipt_number || generateShortCode('RCPT');

    await dbTransaction(async (tx) => {
      await tx.exec(
        "UPDATE payments SET status = 'verified', verified_by = ?, verified_at = ?, receipt_number = ? WHERE id = ?",
        [authResult.ctx.user.id, now, receiptNumber, payment.id]
      );

      if (invoice) {
        const newPaid = Number(invoice.paid_amount) + Number(payment.amount);
        const newStatus = newPaid >= Number(invoice.total_amount) ? 'paid' : 'due_soon';
        await tx.exec('UPDATE invoices SET paid_amount = ?, status = ? WHERE id = ?', [
          newPaid,
          newStatus,
          invoice.id,
        ]);
        await tx.exec("UPDATE subscriptions SET status = 'active' WHERE id = ?", [
          invoice.subscription_id,
        ]);
      }

      await tx.exec(
        `INSERT INTO documents (id, client_id, title, doc_type, reference_id, file_url, file_name, uploaded_by, created_at)
         VALUES (?, ?, ?, 'receipt', ?, ?, ?, ?, ?)`,
        [
          generateId('doc'),
          payment.client_id,
          `Payment Receipt ${receiptNumber}`,
          payment.id,
          `/client/dashboard?tab=payments`,
          `${receiptNumber}.pdf`,
          authResult.ctx.user.id,
          now,
        ]
      );
    });

    if (cli) {
      await dbInsertIgnore(
        `notifications (id, user_id, client_id, type, title, body, link_url, is_read, idempotency_key, created_at)
         VALUES (?, ?, ?, 'announcement', ?, ?, '/client/dashboard?tab=payments', 0, ?, ?)`,
        [
          generateId('ntf'),
          cli.user_id,
          payment.client_id,
          `Payment Verified — Receipt ${receiptNumber}`,
          `Your payment of ${payment.currency} ${Number(payment.amount).toLocaleString()} has been verified and your receipt is ready to download.`,
          `pay_ver_${payment.id}`,
          now,
        ]
      );
    }

    await logAudit({
      actorId: authResult.ctx.user.id,
      actorEmail: authResult.ctx.user.email,
      action: 'payment.verified',
      targetType: 'payment',
      targetId: payment.id,
      details: {receiptNumber, amount: payment.amount},
      ipAddress: getClientIp(req),
    });

    return NextResponse.json({ok: true, status: 'verified', receiptNumber});
  } catch (err) {
    console.error('Verify payment error:', err);
    return NextResponse.json({error: 'Failed to process payment verification.'}, {status: 500});
  }
}

import {NextRequest, NextResponse} from 'next/server';
import {z} from 'zod';
import {getClientIp, logAudit, requireAuth} from '@/lib/auth';
import {runOnboardingWorkflow} from '@/lib/workflows';

const onboardingSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  whatsapp: z.string().trim().min(6).max(40),
  altPhone: z.string().trim().max(40).optional(),
  country: z.string().trim().min(2).max(100),
  city: z.string().trim().min(2).max(100),
  address: z.string().trim().min(4).max(500),
  businessName: z.string().trim().min(2).max(160),
  businessCategory: z.string().trim().min(2).max(120),
  businessWebsite: z.string().trim().max(255).optional(),
  businessAddress: z.string().trim().max(500).optional(),
  businessEmail: z.string().trim().max(255).optional(),
  businessPhone: z.string().trim().max(40).optional(),
  businessDescription: z.string().trim().max(2000).optional(),
  targetAudience: z.string().trim().max(500).optional(),
  targetLocation: z.string().trim().max(255).optional(),
  businessLogoUrl: z.string().max(1500000).optional(),
  socialLinks: z.record(z.string(), z.string()).optional(),
  packageId: z.string().trim().min(2).max(100),
  startDate: z.string().trim().min(8).max(24),
  specialRequirements: z.string().trim().max(2000).optional(),
  signerName: z.string().trim().min(2).max(160),
  signatureDataUrl: z.string().startsWith('data:image/').max(500000),
  acceptedTerms: z.literal(true),
});

export async function POST(req: NextRequest) {
  const authResult = await requireAuth(req);
  if (authResult.error) return authResult.error;

  try {
    const body = await req.json();
    const parsed = onboardingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {error: 'Please complete all required onboarding fields, accept terms, and draw your signature.'},
        {status: 400}
      );
    }

    const ip = getClientIp(req);
    const result = await runOnboardingWorkflow({
      ...parsed.data,
      userId: authResult.ctx.user.id,
      userEmail: authResult.ctx.user.email,
      signerIp: ip,
    });

    await logAudit({
      actorId: authResult.ctx.user.id,
      actorEmail: authResult.ctx.user.email,
      action: 'client.onboarded',
      targetType: 'contract',
      targetId: result.contractId,
      details: {
        packageId: parsed.data.packageId,
        contractNumber: result.contractNumber,
      },
      ipAddress: ip,
    });

    return NextResponse.json({
      ok: true,
      ...result,
    });
  } catch (err) {
    console.error('Onboarding workflow error:', err);
    return NextResponse.json(
      {error: err instanceof Error ? err.message : 'Onboarding submission failed.'},
      {status: 500}
    );
  }
}

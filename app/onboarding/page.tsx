'use client';

import React, {Suspense, useEffect, useState} from 'react';
import {useRouter, useSearchParams} from 'next/navigation';
import {CheckCircle2, Download, FileSignature} from 'lucide-react';
import {SiteHeader} from '@/components/public/SiteHeader';
import {SignaturePad} from '@/components/public/SignaturePad';
import {useAuth} from '@/components/auth/AuthProvider';
import {downloadContractPdf, getCompanyAuthorizedSignatureDataUrl} from '@/lib/pdf';

interface PackageItem {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  monthly_price: number;
  currency: string;
  billing_frequency: string;
  deposit_percent: number;
  second_payment_days: number;
  duration_months: number;
  deliverables_json: string;
}

function OnboardingWizardInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const preselectedSlug = searchParams.get('package') || '';
  const {user, setSession, authFetch, refreshMe} = useAuth();

  const [packages, setPackages] = useState<PackageItem[]>([]);
  const [selectedPkgId, setSelectedPkgId] = useState('');
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Account step (if not logged in)
  const [authMode, setAuthMode] = useState<'register' | 'login'>('register');
  const [accountEmail, setAccountEmail] = useState(() => user?.email || '');
  const [accountPassword, setAccountPassword] = useState('');
  const [verifyToken, setVerifyToken] = useState('');
  const [emailVerified, setEmailVerified] = useState(() => Boolean(user?.email_verified));

  // Personal info
  const [fullName, setFullName] = useState(() => user?.full_name || '');
  const [whatsapp, setWhatsapp] = useState('');
  const [altPhone, setAltPhone] = useState('');
  const [country, setCountry] = useState('Pakistan');
  const [city, setCity] = useState('Islamabad');
  const [address, setAddress] = useState('');

  // Business info
  const [businessName, setBusinessName] = useState('');
  const [businessCategory, setBusinessCategory] = useState('E-Commerce Store');
  const [businessWebsite, setBusinessWebsite] = useState('');
  const [businessAddress, setBusinessAddress] = useState('');
  const [businessEmail, setBusinessEmail] = useState('');
  const [businessPhone, setBusinessPhone] = useState('');
  const [businessDescription, setBusinessDescription] = useState('');
  const [targetAudience, setTargetAudience] = useState('');
  const [targetLocation, setTargetLocation] = useState('');
  const [businessLogoUrl, setBusinessLogoUrl] = useState('');
  const [instagramUrl, setInstagramUrl] = useState('');
  const [facebookUrl, setFacebookUrl] = useState('');

  // Service & Agreement
  const [startDate, setStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [specialRequirements, setSpecialRequirements] = useState('');
  const [signerName, setSignerName] = useState(() => user?.full_name || '');
  const [signatureDataUrl, setSignatureDataUrl] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  const [completedResult, setCompletedResult] = useState<{
    contractId: string;
    contractNumber: string;
  } | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/public/site')
      .then((r) => r.json())
      .then((d) => {
        if (!active) return;
        const pkgs: PackageItem[] = d.packages || [];
        setPackages(pkgs);
        const match = pkgs.find((p) => p.slug === preselectedSlug || p.id === preselectedSlug);
        setSelectedPkgId(match?.id || pkgs[1]?.id || pkgs[0]?.id || '');
      });
    return () => {
      active = false;
    };
  }, [preselectedSlug]);

  const selectedPackage = packages.find((p) => p.id === selectedPkgId);

  function handleLogoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1024 * 1024) {
      setError('Business logo must be under 1 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setBusinessLogoUrl(String(reader.result || ''));
    reader.readAsDataURL(file);
  }

  async function handleAccountStep(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      if (authMode === 'register') {
        const res = await fetch('/api/auth/register', {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({
            fullName: fullName || accountEmail.split('@')[0],
            email: accountEmail,
            password: accountPassword,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Registration failed.');
        setSession(data.token, data.user, null);
        setVerifyToken(data.verificationToken || '');
        // Verify automatically upon user confirmation click below or allow explicit verify
      } else {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({email: accountEmail, password: accountPassword}),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Sign-in failed.');
        setSession(data.token, data.user, data.client || null);
        setEmailVerified(Boolean(data.user.email_verified));
        setStep(2);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Account error.');
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyEmail() {
    setLoading(true);
    try {
      const res = await authFetch('/api/auth/verify-email', {
        method: 'POST',
        body: JSON.stringify({token: verifyToken || 'confirm-self'}),
      });
      if (res.ok) {
        setEmailVerified(true);
        await refreshMe();
        setStep(2);
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleFinalSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!signatureDataUrl) {
      setError('Please sign inside the signature pad before submitting.');
      return;
    }
    if (!acceptedTerms) {
      setError('Please accept the Terms and Service Agreement.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await authFetch('/api/onboarding', {
        method: 'POST',
        body: JSON.stringify({
          fullName,
          whatsapp,
          altPhone,
          country,
          city,
          address,
          businessName,
          businessCategory,
          businessWebsite,
          businessAddress: businessAddress || address,
          businessEmail: businessEmail || accountEmail,
          businessPhone: businessPhone || whatsapp,
          businessDescription,
          targetAudience,
          targetLocation,
          businessLogoUrl,
          socialLinks: {instagram: instagramUrl, facebook: facebookUrl},
          packageId: selectedPkgId,
          startDate,
          specialRequirements,
          signerName,
          signatureDataUrl,
          acceptedTerms: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Onboarding failed.');
      await refreshMe();
      setCompletedResult({
        contractId: data.contractId,
        contractNumber: data.contractNumber,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Submission error.');
    } finally {
      setLoading(false);
    }
  }

  if (completedResult && selectedPackage) {
    const deliverables: string[] = JSON.parse(selectedPackage.deliverables_json || '[]');
    return (
      <div className="mx-auto max-w-2xl px-6 py-16">
        <div className="rounded-2xl border border-emerald-200 bg-white p-8 space-y-6">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="h-7 w-7 text-emerald-600 shrink-0" />
            <div>
              <h1 className="text-2xl font-bold text-[#161412]">
                Onboarding Complete & Contract Generated
              </h1>
              <p className="mt-1 text-sm text-[#4A453F]">
                Service Agreement <span className="font-mono font-semibold">{completedResult.contractNumber}</span>, your initial milestone invoices, and your private project workspace are ready.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              onClick={() =>
                void downloadContractPdf({
                  contract_number: completedResult.contractNumber,
                  version: 1,
                  package_name: selectedPackage.name,
                  monthly_price: Number(selectedPackage.monthly_price),
                  currency: selectedPackage.currency,
                  payment_terms: `${selectedPackage.deposit_percent}% advance due upon onboarding, remaining ${100 - selectedPackage.deposit_percent}% due in ${selectedPackage.second_payment_days} days.`,
                  deliverables,
                  start_date: startDate,
                  body_text: `Service Agreement ${completedResult.contractNumber} between ADGO Digital (Pvt.) Ltd. and ${businessName} (${fullName}) for ${selectedPackage.name}.`,
                  signer_name: signerName,
                  signature_data_url: signatureDataUrl,
                  signed_at: new Date().toISOString(),
                  signer_ip: 'Verified Session',
                  client_name: fullName,
                  business_name: businessName,
                  client_email: businessEmail || accountEmail,
                  client_whatsapp: whatsapp,
                  client_address: [businessAddress || address, city, country].filter(Boolean).join(', '),
                  special_requirements: specialRequirements,
                  billing_frequency: selectedPackage.billing_frequency,
                  duration_months: selectedPackage.duration_months,
                })
              }
              className="inline-flex items-center gap-2 rounded-lg border border-[#D8CEC0] px-4 py-2.5 text-sm font-medium text-[#161412] hover:bg-[#FAF7F2]"
            >
              <Download className="h-4 w-4" />
              Download Signed Contract PDF
            </button>
            <button
              type="button"
              onClick={() => router.push('/client/dashboard')}
              className="inline-flex items-center gap-2 rounded-lg bg-[#B48453] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#9A6F42]"
            >
              Open Client Dashboard & Pay Deposit
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <main className="mx-auto max-w-5xl px-6 py-12">
      <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-[#9A6F42]">Client Onboarding & Digital Agreement</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-[#161412]">
            Activate Your ADGO Digital Growth Workspace
          </h1>
        </div>
        <div className="font-mono text-xs text-[#6E675F]">Step {step} of 4</div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left Main Wizard */}
        <div className="lg:col-span-8 rounded-2xl border border-[#E6DDD0] bg-white p-7">
          {step === 1 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-lg font-bold text-[#161412]">1. Select Package & Verify Account</h2>
                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {packages.map((pkg) => (
                    <button
                      key={pkg.id}
                      type="button"
                      onClick={() => setSelectedPkgId(pkg.id)}
                      className={`rounded-xl border p-4 text-left transition-colors ${
                        selectedPkgId === pkg.id
                          ? 'border-[#B48453] bg-[#FAF7F2]'
                          : 'border-[#E6DDD0] hover:border-[#C59B6D]'
                      }`}
                    >
                      <div className="text-sm font-semibold text-[#161412]">{pkg.name}</div>
                      <div className="mt-1 font-mono text-sm font-bold text-[#9A6F42] tabular-nums">
                        {pkg.currency} {Number(pkg.monthly_price).toLocaleString()} / {pkg.billing_frequency}
                      </div>
                      <div className="mt-1 text-xs text-[#6E675F]">
                        {pkg.deposit_percent}% advance · {100 - pkg.deposit_percent}% Day {pkg.second_payment_days}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {!user ? (
                <form onSubmit={handleAccountStep} className="space-y-4 border-t border-[#E6DDD0] pt-6">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-[#161412]">
                      {authMode === 'register' ? 'Create Client Account' : 'Sign In to Existing Account'}
                    </h3>
                    <button
                      type="button"
                      onClick={() => setAuthMode(authMode === 'register' ? 'login' : 'register')}
                      className="text-xs font-medium text-[#9A6F42] hover:underline"
                    >
                      {authMode === 'register' ? 'Already have an account? Sign In' : 'New client? Register'}
                    </button>
                  </div>
                  {authMode === 'register' && (
                    <div>
                      <label className="mb-1 block text-xs font-medium text-[#3B3630]">Full Name</label>
                      <input
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        className="w-full rounded-lg border border-[#D8CEC0] px-3.5 py-2 text-sm focus:border-[#B48453] focus:outline-none"
                      />
                    </div>
                  )}
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-[#3B3630]">Email</label>
                      <input
                        type="email"
                        required
                        value={accountEmail}
                        onChange={(e) => setAccountEmail(e.target.value)}
                        className="w-full rounded-lg border border-[#D8CEC0] px-3.5 py-2 text-sm focus:border-[#B48453] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-[#3B3630]">Password</label>
                      <input
                        type="password"
                        required
                        minLength={8}
                        value={accountPassword}
                        onChange={(e) => setAccountPassword(e.target.value)}
                        className="w-full rounded-lg border border-[#D8CEC0] px-3.5 py-2 text-sm focus:border-[#B48453] focus:outline-none"
                      />
                    </div>
                  </div>
                  {error && <p className="text-xs text-rose-600">{error}</p>}
                  <button
                    type="submit"
                    disabled={loading}
                    className="rounded-lg bg-[#B48453] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#9A6F42]"
                  >
                    {loading ? 'Processing...' : authMode === 'register' ? 'Create Account & Verify' : 'Sign In & Continue'}
                  </button>
                </form>
              ) : !emailVerified ? (
                <div className="space-y-3 border-t border-[#E6DDD0] pt-6">
                  <div className="text-sm font-semibold text-[#161412]">Verify Your Email ({user.email})</div>
                  <p className="text-xs text-[#4A453F]">
                    Click below to verify your email address and proceed to business onboarding.
                  </p>
                  <button
                    type="button"
                    onClick={handleVerifyEmail}
                    disabled={loading}
                    className="rounded-lg bg-[#161412] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#2A251F]"
                  >
                    Confirm Email & Continue
                  </button>
                </div>
              ) : (
                <div className="border-t border-[#E6DDD0] pt-6 flex items-center justify-between">
                  <div className="text-xs text-emerald-700 font-medium">
                    Signed in & verified as {user.email}
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="rounded-lg bg-[#B48453] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#9A6F42]"
                  >
                    Continue to Personal Info
                  </button>
                </div>
              )}
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <h2 className="text-lg font-bold text-[#161412]">2. Personal & Contact Information</h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Full Name</label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">WhatsApp Number</label>
                  <input
                    type="tel"
                    required
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    placeholder="+92 300 0000000"
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Alternative Phone</label>
                  <input
                    type="tel"
                    value={altPhone}
                    onChange={(e) => setAltPhone(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Country</label>
                  <input
                    type="text"
                    required
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">City</label>
                  <input
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Full Address</label>
                  <input
                    type="text"
                    required
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Street, sector / area"
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="flex justify-between pt-4">
                <button type="button" onClick={() => setStep(1)} className="rounded-lg border border-slate-200 px-4 py-2 text-sm">
                  Back
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!fullName || !whatsapp || !city || !address) {
                      setError('Please fill out name, WhatsApp, city, and address.');
                      return;
                    }
                    setError('');
                    setStep(3);
                  }}
                  className="rounded-lg bg-[#B48453] px-5 py-2 text-sm font-semibold text-white hover:bg-[#9A6F42]"
                >
                  Continue to Business Info
                </button>
              </div>
              {error && <p className="text-xs text-rose-600">{error}</p>}
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <h2 className="text-lg font-bold text-[#161412]">3. Business Profile & Target Market</h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Business Name</label>
                  <input
                    type="text"
                    required
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Business Category</label>
                  <select
                    value={businessCategory}
                    onChange={(e) => setBusinessCategory(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
                  >
                    <option>E-Commerce Store</option>
                    <option>Clinic / Healthcare</option>
                    <option>Restaurant / Hospitality</option>
                    <option>Salon / Wellness</option>
                    <option>Real Estate</option>
                    <option>Startup / SaaS</option>
                    <option>Local Service Business</option>
                    <option>Other</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Business Website</label>
                  <input
                    type="url"
                    value={businessWebsite}
                    onChange={(e) => setBusinessWebsite(e.target.value)}
                    placeholder="https://..."
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Target Location</label>
                  <input
                    type="text"
                    value={targetLocation}
                    onChange={(e) => setTargetLocation(e.target.value)}
                    placeholder="e.g. Islamabad, UK, USA"
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Instagram URL</label>
                  <input
                    type="text"
                    value={instagramUrl}
                    onChange={(e) => setInstagramUrl(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Facebook URL</label>
                  <input
                    type="text"
                    value={facebookUrl}
                    onChange={(e) => setFacebookUrl(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Business Description & Target Audience</label>
                <textarea
                  rows={3}
                  value={businessDescription}
                  onChange={(e) => setBusinessDescription(e.target.value)}
                  placeholder="Describe your products, ideal customers, and key competitors..."
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Start Date</label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Business Logo (Optional, &lt;1MB)</label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleLogoUpload}
                    className="w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-2 file:text-xs file:font-medium"
                  />
                </div>
              </div>
              <div className="flex justify-between pt-4">
                <button type="button" onClick={() => setStep(2)} className="rounded-lg border border-slate-200 px-4 py-2 text-sm">
                  Back
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!businessName) {
                      setError('Business name is required.');
                      return;
                    }
                    setError('');
                    setStep(4);
                  }}
                  className="rounded-lg bg-[#B48453] px-5 py-2 text-sm font-semibold text-white hover:bg-[#9A6F42]"
                >
                  Review & Sign Agreement
                </button>
              </div>
              {error && <p className="text-xs text-rose-600">{error}</p>}
            </div>
          )}

          {step === 4 && (
            <form onSubmit={handleFinalSubmit} className="space-y-5">
              <div className="flex items-center gap-2">
                <FileSignature className="h-5 w-5 text-[#B48453]" />
                <h2 className="text-lg font-bold text-[#161412]">4. Review & Electronic Service Agreement</h2>
              </div>

              {/* Live Official ADGO Letterhead Agreement Preview (Safe Middle Zone Only) */}
              {selectedPackage && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#3B3630]">
                      Official ADGO Letterhead Agreement Preview
                    </span>
                    <span className="text-[11px] text-[#7A7167]">
                      Formatted inside header &amp; footer safe area
                    </span>
                  </div>
                  <div
                    className="relative mx-auto w-full max-w-[620px] aspect-[210/297] rounded-xl border border-[#D8CEC0] bg-white bg-cover bg-top bg-no-repeat shadow-sm overflow-hidden"
                    style={{backgroundImage: "url('/images/adgo-letterhead.png')"}}
                  >
                    <div className="absolute inset-x-[7.5%] top-[19.5%] bottom-[9.5%] overflow-y-auto pr-1 text-[10.5px] leading-snug text-[#161412] space-y-2.5">
                      <div className="flex items-baseline justify-between border-b border-[#B48453]/60 pb-1.5">
                        <span className="font-bold tracking-wide text-xs text-[#161412]">
                          SERVICE AGREEMENT
                        </span>
                        <span className="text-[9.5px] text-[#6E675F]">
                          Effective: {startDate}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 gap-1.5 rounded-lg border border-[#E6DDD0] bg-[#FAF7F2]/90 p-2.5 sm:grid-cols-2 text-[10px]">
                        <div>
                          <span className="font-semibold text-[#7A7167]">Client Name:</span>{' '}
                          <span className="font-medium">{fullName || '-'}</span>
                        </div>
                        <div>
                          <span className="font-semibold text-[#7A7167]">Package Name:</span>{' '}
                          <span className="font-medium">{selectedPackage.name}</span>
                        </div>
                        <div>
                          <span className="font-semibold text-[#7A7167]">Business Name:</span>{' '}
                          <span className="font-medium">{businessName || '-'}</span>
                        </div>
                        <div>
                          <span className="font-semibold text-[#7A7167]">WhatsApp:</span>{' '}
                          <span className="font-medium">{whatsapp || '-'}</span>
                        </div>
                        <div>
                          <span className="font-semibold text-[#7A7167]">Email:</span>{' '}
                          <span className="font-medium break-all">{businessEmail || accountEmail || '-'}</span>
                        </div>
                        <div>
                          <span className="font-semibold text-[#7A7167]">Address:</span>{' '}
                          <span className="font-medium">
                            {[businessAddress || address, city, country].filter(Boolean).join(', ') || '-'}
                          </span>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <div className="font-bold text-[10px] uppercase tracking-wide text-[#9A6F42]">
                          Complete Package Details
                        </div>
                        <div className="text-[10px] text-[#3B3630]">
                          <strong>{selectedPackage.name}</strong> — {selectedPackage.currency}{' '}
                          {Number(selectedPackage.monthly_price).toLocaleString()} / {selectedPackage.billing_frequency} (
                          {selectedPackage.deposit_percent}% advance due now,{' '}
                          {100 - selectedPackage.deposit_percent}% after {selectedPackage.second_payment_days} days)
                        </div>
                        <ul className="grid grid-cols-1 gap-0.5 pl-3 list-disc text-[9.5px] text-[#3B3630]">
                          {(JSON.parse(selectedPackage.deliverables_json || '[]') as string[]).map((d, i) => (
                            <li key={i}>{d}</li>
                          ))}
                        </ul>
                      </div>

                      {specialRequirements.trim() && (
                        <div className="rounded-md border border-[#B48453]/50 bg-[#FDF9F3]/95 p-2">
                          <div className="font-bold text-[9.5px] uppercase text-[#9A6F42]">
                            Client Addition / Special Requirements
                          </div>
                          <p className="mt-0.5 whitespace-pre-line text-[9.5px] text-[#161412]">
                            {specialRequirements}
                          </p>
                        </div>
                      )}

                      <div className="space-y-0.5 text-[9px] text-[#4A453F]">
                        <div className="font-bold uppercase text-[#161412]">Terms &amp; Conditions</div>
                        <p>
                          1. Agency executes contracted deliverables &amp; publishes Client Portal reports; Client provides assets &amp; approvals. 2. Up to two (2) revision rounds per deliverable batch. 3. 14 days written notice before renewal for cancellation. 4. All client credentials &amp; business data remain strictly confidential.
                        </p>
                      </div>

                      <div className="grid grid-cols-2 gap-2 pt-1">
                        <div className="rounded border border-[#E6DDD0] bg-[#FAF7F2]/95 p-2">
                          <div className="text-[8.5px] font-bold uppercase text-[#9A6F42]">
                            Company Authorized Signature
                          </div>
                          <div className="my-1 flex h-9 items-center">
                            {getCompanyAuthorizedSignatureDataUrl() ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={getCompanyAuthorizedSignatureDataUrl()}
                                alt="ADGO Authorized Signature"
                                className="h-9 w-auto object-contain"
                              />
                            ) : (
                              <span className="text-[9px] italic text-[#7A7167]">ADGO Authorized Signatory</span>
                            )}
                          </div>
                          <div className="border-t border-[#B48453]/60 pt-1 text-[8.5px] font-semibold text-[#161412]">
                            ADGO Digital (Pvt.) Ltd.
                          </div>
                        </div>
                        <div className="rounded border border-[#E6DDD0] bg-[#FAF7F2]/95 p-2">
                          <div className="text-[8.5px] font-bold uppercase text-[#9A6F42]">
                            Client Authorized Signature
                          </div>
                          <div className="my-1 flex h-9 items-center">
                            {signatureDataUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={signatureDataUrl}
                                alt="Client Signature"
                                className="h-9 w-auto object-contain"
                              />
                            ) : (
                              <span className="text-[9px] italic text-[#7A7167]">Draw signature below...</span>
                            )}
                          </div>
                          <div className="border-t border-[#B48453]/60 pt-1 text-[8.5px] font-semibold text-[#161412]">
                            {signerName || fullName || 'Authorized Signatory'}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-medium text-[#3B3630]">
                  Client Addition / Special Requirements (Optional — printed on signed letterhead if needed)
                </label>
                <textarea
                  rows={2}
                  value={specialRequirements}
                  onChange={(e) => setSpecialRequirements(e.target.value)}
                  placeholder="Add any custom deliverables, notes, or timeline additions you want included on the agreement..."
                  className="w-full rounded-lg border border-[#D8CEC0] px-3.5 py-2 text-sm focus:border-[#B48453] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#3B3630]">Authorized Signatory Full Name</label>
                <input
                  type="text"
                  required
                  value={signerName}
                  onChange={(e) => setSignerName(e.target.value)}
                  className="w-full rounded-lg border border-[#D8CEC0] px-3.5 py-2 text-sm focus:border-[#B48453] focus:outline-none"
                />
              </div>

              <SignaturePad onChange={setSignatureDataUrl} />

              <label className="flex items-start gap-2.5 text-xs text-[#3B3630]">
                <input
                  type="checkbox"
                  checked={acceptedTerms}
                  onChange={(e) => setAcceptedTerms(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-[#D8CEC0] text-[#B48453]"
                />
                <span>
                  I confirm that I am authorized to bind {businessName || 'this business'} to the ADGO Digital Service Agreement, revision policy, and milestone payment schedule, and consent to electronic signature audit logging.
                </span>
              </label>

              {error && <p className="text-xs font-medium text-rose-600">{error}</p>}

              <div className="flex justify-between pt-2">
                <button type="button" onClick={() => setStep(3)} className="rounded-lg border border-[#E6DDD0] px-4 py-2 text-sm">
                  Back
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="rounded-lg bg-[#B48453] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#9A6F42] disabled:opacity-60"
                >
                  {loading ? 'Generating Contract & Workspace...' : 'Sign Agreement & Activate Workspace'}
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Right Sticky Payment Schedule Summary */}
        <aside className="lg:col-span-4">
          {selectedPackage && (
            <div className="rounded-2xl border border-[#E6DDD0] bg-white p-6 space-y-4">
              <div className="text-xs font-medium text-[#7A7167]">Order & Installment Summary</div>
              <h3 className="text-xl font-bold text-[#161412]">{selectedPackage.name}</h3>
              <p className="text-xs text-[#4A453F]">{selectedPackage.tagline}</p>

              <div className="border-y border-[#E6DDD0] py-4 space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-[#4A453F]">Package Total</span>
                  <span className="font-mono font-bold text-[#161412] tabular-nums">
                    {selectedPackage.currency} {Number(selectedPackage.monthly_price).toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-[#4A453F]">
                    Due on Onboarding ({selectedPackage.deposit_percent}%)
                  </span>
                  <span className="font-mono font-semibold text-[#9A6F42] tabular-nums">
                    {selectedPackage.currency}{' '}
                    {Math.round(
                      (Number(selectedPackage.monthly_price) * selectedPackage.deposit_percent) / 100
                    ).toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-[#4A453F]">
                    Due in {selectedPackage.second_payment_days} Days ({100 - selectedPackage.deposit_percent}%)
                  </span>
                  <span className="font-mono text-[#3B3630] tabular-nums">
                    {selectedPackage.currency}{' '}
                    {(
                      Number(selectedPackage.monthly_price) -
                      Math.round(
                        (Number(selectedPackage.monthly_price) * selectedPackage.deposit_percent) / 100
                      )
                    ).toLocaleString()}
                  </span>
                </div>
              </div>

              <div className="text-xs text-[#6E675F]">
                Includes automated PDF Service Agreement, 9-track Project Board, Encrypted Credentials Vault, and Client Portal access.
              </div>
            </div>
          )}
        </aside>
      </div>
    </main>
  );
}

export default function OnboardingPage() {
  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#161412]">
      <SiteHeader />
      <Suspense fallback={<div className="p-12 text-center text-sm text-[#6E675F]">Loading onboarding...</div>}>
        <OnboardingWizardInner />
      </Suspense>
    </div>
  );
}

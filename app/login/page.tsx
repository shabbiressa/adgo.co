'use client';

import React, {useEffect, useState} from 'react';
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {Lock, ShieldCheck} from 'lucide-react';
import {SiteHeader} from '@/components/public/SiteHeader';
import {useAuth} from '@/components/auth/AuthProvider';

export default function LoginPage() {
  const router = useRouter();
  const {setSession} = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const [adminClaimed, setAdminClaimed] = useState<boolean | null>(null);
  const [envPasscodeRequired, setEnvPasscodeRequired] = useState(false);
  const [showClaimForm, setShowClaimForm] = useState(false);
  const [claimName, setClaimName] = useState('');
  const [claimEmail, setClaimEmail] = useState('');
  const [claimPassword, setClaimPassword] = useState('');
  const [claimPasscode, setClaimPasscode] = useState('');

  useEffect(() => {
    fetch('/api/auth/admin-claim')
      .then((r) => r.json())
      .then((d) => {
        setAdminClaimed(Boolean(d.claimed));
        setEnvPasscodeRequired(Boolean(d.envPasscodeConfigured));
      })
      .catch(() => setAdminClaimed(true));
  }, []);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({email, password}),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Sign-in failed.');
      setSession(data.token, data.user, data.client || null);
      if (data.user.role === 'client') {
        router.push(data.client ? '/client/dashboard' : '/onboarding');
      } else {
        router.push('/admin');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed.');
    } finally {
      setLoading(false);
    }
  }

  async function handleClaimAdmin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/auth/admin-claim', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          fullName: claimName,
          email: claimEmail,
          password: claimPassword,
          passcode: claimPasscode || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to claim Super Admin.');
      setSession(data.token, data.user, null);
      router.push('/admin');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Claim failed.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#161412]">
      <SiteHeader />
      <main className="mx-auto max-w-md px-6 py-16">
        <div className="rounded-2xl border border-[#E6DDD0] bg-white p-8 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-medium text-[#9A6F42]">
            <Lock className="h-4 w-4" />
            <span>ADGO Digital Workspace</span>
          </div>
          <h1 className="mt-2 text-2xl font-bold text-[#161412]">Sign In to Your Portal</h1>
          <p className="mt-1 text-sm text-[#4A453F]">
            Access your Client Dashboard, Contracts, Invoices, or Super Admin Console.
          </p>

          {!showClaimForm ? (
            <form onSubmit={handleLogin} className="mt-6 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#3B3630]">Email or Username</label>
                <input
                  type="text"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin or you@company.com"
                  className="w-full rounded-lg border border-[#D8CEC0] px-3.5 py-2.5 text-sm text-[#161412] focus:border-[#B48453] focus:outline-none"
                />
              </div>
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="text-xs font-medium text-[#3B3630]">Password</label>
                  <Link href="/forgot-password" className="text-xs text-[#9A6F42] hover:underline">
                    Forgot password?
                  </Link>
                </div>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full rounded-lg border border-[#D8CEC0] px-3.5 py-2.5 text-sm text-[#161412] focus:border-[#B48453] focus:outline-none"
                />
              </div>

              {error && <p className="text-xs font-medium text-rose-600">{error}</p>}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-lg bg-[#B48453] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#9A6F42] transition-colors disabled:opacity-60"
              >
                {loading ? 'Signing In...' : 'Sign In'}
              </button>

              <div className="pt-2 text-center text-xs text-[#6E675F]">
                New client?{' '}
                <Link href="/register" className="font-semibold text-[#9A6F42] hover:underline">
                  Create an account
                </Link>{' '}
                or{' '}
                <Link href="/onboarding" className="font-semibold text-[#9A6F42] hover:underline">
                  purchase a package
                </Link>
              </div>
            </form>
          ) : (
            <form onSubmit={handleClaimAdmin} className="mt-6 space-y-4">
              <div className="rounded-lg border border-[#E6DDD0] bg-[#FAF7F2] p-3 text-xs text-[#3B3630]">
                First-Run Setup: Create the primary Super Admin account. Once claimed, this setup form locks permanently.
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#3B3630]">Full Name</label>
                <input
                  type="text"
                  required
                  value={claimName}
                  onChange={(e) => setClaimName(e.target.value)}
                  placeholder="Agency Director"
                  className="w-full rounded-lg border border-[#D8CEC0] px-3.5 py-2.5 text-sm text-[#161412] focus:border-[#B48453] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#3B3630]">Admin Email</label>
                <input
                  type="email"
                  required
                  value={claimEmail}
                  onChange={(e) => setClaimEmail(e.target.value)}
                  placeholder="admin@adgodigital.co"
                  className="w-full rounded-lg border border-[#D8CEC0] px-3.5 py-2.5 text-sm text-[#161412] focus:border-[#B48453] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#3B3630]">Password (8+ chars)</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={claimPassword}
                  onChange={(e) => setClaimPassword(e.target.value)}
                  placeholder="Choose a strong password"
                  className="w-full rounded-lg border border-[#D8CEC0] px-3.5 py-2.5 text-sm text-[#161412] focus:border-[#B48453] focus:outline-none"
                />
              </div>
              {envPasscodeRequired && (
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#3B3630]">ADMIN_PASSCODE</label>
                  <input
                    type="password"
                    required
                    value={claimPasscode}
                    onChange={(e) => setClaimPasscode(e.target.value)}
                    placeholder="Configured environment passcode"
                    className="w-full rounded-lg border border-[#D8CEC0] px-3.5 py-2.5 text-sm text-[#161412] focus:border-[#B48453] focus:outline-none"
                  />
                </div>
              )}

              {error && <p className="text-xs font-medium text-rose-600">{error}</p>}

              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 rounded-lg bg-[#161412] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#2A251F] disabled:opacity-60"
                >
                  {loading ? 'Provisioning...' : 'Claim Super Admin'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowClaimForm(false)}
                  className="rounded-lg border border-[#E6DDD0] px-4 py-2.5 text-sm text-[#3B3630]"
                >
                  Back
                </button>
              </div>
            </form>
          )}

          {adminClaimed === false && !showClaimForm && (
            <div className="mt-6 border-t border-[#E6DDD0] pt-5">
              <button
                type="button"
                onClick={() => setShowClaimForm(true)}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-[#D8CEC0] bg-[#FAF7F2] px-4 py-2.5 text-xs font-semibold text-[#161412] hover:bg-[#F3ECE1]"
              >
                <ShieldCheck className="h-4 w-4 text-[#B48453]" />
                First-Run Setup: Claim Super Admin Account
              </button>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

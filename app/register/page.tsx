'use client';

import React, {useState} from 'react';
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {CheckCircle2, UserPlus} from 'lucide-react';
import {SiteHeader} from '@/components/public/SiteHeader';
import {useAuth} from '@/components/auth/AuthProvider';

export default function RegisterPage() {
  const router = useRouter();
  const {setSession, authFetch} = useAuth();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [registered, setRegistered] = useState(false);
  const [verified, setVerified] = useState(false);

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({fullName, email, password}),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Registration failed.');
      setSession(data.token, data.user, null);
      setVerificationCode(data.verificationToken || '');
      setRegistered(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration error.');
    } finally {
      setLoading(false);
    }
  }

  async function handleVerify() {
    setLoading(true);
    try {
      const res = await authFetch('/api/auth/verify-email', {
        method: 'POST',
        body: JSON.stringify({token: verificationCode || 'confirm-self'}),
      });
      if (res.ok) {
        setVerified(true);
      }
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
            <UserPlus className="h-4 w-4" />
            <span>Client Registration</span>
          </div>
          <h1 className="mt-2 text-2xl font-bold text-[#161412]">Create Client Account</h1>
          <p className="mt-1 text-sm text-[#4A453F]">
            Register to select a package, sign your service agreement, and access your workspace.
          </p>

          {!registered ? (
            <form onSubmit={handleRegister} className="mt-6 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#3B3630]">Full Name</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Your full name"
                  className="w-full rounded-lg border border-[#D8CEC0] px-3.5 py-2.5 text-sm text-[#161412] focus:border-[#B48453] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#3B3630]">Email Address</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.com"
                  className="w-full rounded-lg border border-[#D8CEC0] px-3.5 py-2.5 text-sm text-[#161412] focus:border-[#B48453] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#3B3630]">Password (8+ chars)</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Create a secure password"
                  className="w-full rounded-lg border border-[#D8CEC0] px-3.5 py-2.5 text-sm text-[#161412] focus:border-[#B48453] focus:outline-none"
                />
              </div>

              {error && <p className="text-xs font-medium text-rose-600">{error}</p>}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-lg bg-[#B48453] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#9A6F42] transition-colors disabled:opacity-60"
              >
                {loading ? 'Creating Account...' : 'Create Account'}
              </button>

              <p className="text-center text-xs text-[#6E675F]">
                Already registered?{' '}
                <Link href="/login" className="font-semibold text-[#9A6F42] hover:underline">
                  Sign in
                </Link>
              </p>
            </form>
          ) : (
            <div className="mt-6 space-y-4">
              {!verified ? (
                <div className="rounded-xl border border-[#E6DDD0] bg-[#FAF7F2] p-5 space-y-3">
                  <div className="text-sm font-semibold text-[#161412]">Verify Your Email</div>
                  <p className="text-xs text-[#4A453F]">
                    Confirm your email verification token to unlock onboarding and contract signing.
                  </p>
                  <input
                    type="text"
                    value={verificationCode}
                    onChange={(e) => setVerificationCode(e.target.value)}
                    className="w-full rounded-lg border border-[#D8CEC0] bg-white px-3 py-2 font-mono text-xs"
                  />
                  <button
                    type="button"
                    onClick={handleVerify}
                    disabled={loading}
                    className="w-full rounded-lg bg-[#161412] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#2A251F]"
                  >
                    Confirm Email Verification
                  </button>
                </div>
              ) : (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5 space-y-3">
                  <div className="flex items-center gap-2 text-sm font-semibold text-emerald-900">
                    <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                    <span>Email Verified</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => router.push('/onboarding')}
                    className="w-full rounded-lg bg-[#B48453] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#9A6F42]"
                  >
                    Continue to Package Onboarding
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

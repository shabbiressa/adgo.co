'use client';

import React, {useState} from 'react';
import Link from 'next/link';
import {SiteHeader} from '@/components/public/SiteHeader';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [step, setStep] = useState<'request' | 'confirm' | 'done'>('request');
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  async function handleRequest(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    const res = await fetch('/api/auth/reset-password', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({email}),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || 'Request failed.');
      return;
    }
    if (data.resetTokenPreview) setToken(data.resetTokenPreview);
    setMsg(data.message || 'Check your token to continue.');
    setStep('confirm');
  }

  async function handleConfirm(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    const res = await fetch('/api/auth/reset-password', {
      method: 'PUT',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({token, newPassword}),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || 'Reset failed.');
      return;
    }
    setMsg(data.message);
    setStep('done');
  }

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#161412]">
      <SiteHeader />
      <main className="mx-auto max-w-md px-6 py-16">
        <div className="rounded-2xl border border-[#E6DDD0] bg-white p-8 shadow-sm">
          <h1 className="text-2xl font-bold text-[#161412]">Reset Password</h1>
          <p className="mt-1 text-sm text-[#4A453F]">
            Recover access to your ADGO Digital client or team account.
          </p>

          {step === 'request' && (
            <form onSubmit={handleRequest} className="mt-6 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#3B3630]">Account Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-lg border border-[#D8CEC0] px-3.5 py-2.5 text-sm text-[#161412] focus:border-[#B48453] focus:outline-none"
                />
              </div>
              {error && <p className="text-xs text-rose-600">{error}</p>}
              <button type="submit" className="w-full rounded-lg bg-[#B48453] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#9A6F42] transition-colors">
                Request Reset Token
              </button>
            </form>
          )}

          {step === 'confirm' && (
            <form onSubmit={handleConfirm} className="mt-6 space-y-4">
              {msg && <p className="text-xs text-[#9A6F42] bg-[#FAF7F2] border border-[#E6DDD0] p-3 rounded-lg">{msg}</p>}
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#3B3630]">Reset Token</label>
                <input
                  type="text"
                  required
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  className="w-full rounded-lg border border-[#D8CEC0] px-3.5 py-2.5 font-mono text-xs"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#3B3630]">New Password (8+ chars)</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full rounded-lg border border-[#D8CEC0] px-3.5 py-2.5 text-sm"
                />
              </div>
              {error && <p className="text-xs text-rose-600">{error}</p>}
              <button type="submit" className="w-full rounded-lg bg-[#161412] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#2A251F]">
                Update Password
              </button>
            </form>
          )}

          {step === 'done' && (
            <div className="mt-6 space-y-4">
              <p className="text-sm text-emerald-700">{msg}</p>
              <Link
                href="/login"
                className="inline-flex w-full items-center justify-center rounded-lg bg-[#B48453] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#9A6F42]"
              >
                Return to Sign In
              </Link>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

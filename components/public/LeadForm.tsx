'use client';

import React, {useState} from 'react';
import {CheckCircle2, Send} from 'lucide-react';

interface LeadFormProps {
  defaultService?: string;
  source?: string;
}

export function LeadForm({defaultService = '', source = 'contact_form'}: LeadFormProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [company, setCompany] = useState('');
  const [serviceInterest, setServiceInterest] = useState(defaultService || 'Search Engine Optimization (SEO)');
  const [budget, setBudget] = useState('PKR 40,000 - 85,000 / mo');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          type: 'lead',
          name,
          email,
          phone,
          whatsapp: phone,
          company,
          serviceInterest,
          budget,
          source,
          message,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to submit inquiry.');
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Submission error.');
    } finally {
      setLoading(false);
    }
  }

  if (submitted) {
    return (
      <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-8 text-slate-900">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="h-6 w-6 text-emerald-600 shrink-0 mt-0.5" />
          <div>
            <h3 className="text-lg font-semibold">Project Inquiry Received</h3>
            <p className="mt-1 text-sm text-slate-600">
              Thank you, {name}. Your requirements have been logged in our CRM and assigned to our strategy desk.
            </p>
            <button
              type="button"
              onClick={() => {
                setSubmitted(false);
                setName('');
                setEmail('');
                setPhone('');
                setCompany('');
                setMessage('');
              }}
              className="mt-4 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50"
            >
              Submit Another Inquiry
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-xs font-medium text-[#3B3630]">Full Name</label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your full name"
            className="w-full rounded-lg border border-[#D8CEC0] bg-white px-3.5 py-2.5 text-sm text-[#161412] focus:border-[#B48453] focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-medium text-[#3B3630]">Work Email</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@company.com"
            className="w-full rounded-lg border border-[#D8CEC0] bg-white px-3.5 py-2.5 text-sm text-[#161412] focus:border-[#B48453] focus:outline-none"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-xs font-medium text-[#3B3630]">WhatsApp / Phone</label>
          <input
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+92 300 0000000"
            className="w-full rounded-lg border border-[#D8CEC0] bg-white px-3.5 py-2.5 text-sm text-[#161412] focus:border-[#B48453] focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-medium text-[#3B3630]">Business Name</label>
          <input
            type="text"
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            placeholder="Company or brand"
            className="w-full rounded-lg border border-[#D8CEC0] bg-white px-3.5 py-2.5 text-sm text-[#161412] focus:border-[#B48453] focus:outline-none"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-xs font-medium text-[#3B3630]">Primary Service</label>
          <select
            value={serviceInterest}
            onChange={(e) => setServiceInterest(e.target.value)}
            className="w-full rounded-lg border border-[#D8CEC0] bg-white px-3.5 py-2.5 text-sm text-[#161412] focus:border-[#B48453] focus:outline-none"
          >
            <option>Search Engine Optimization (SEO)</option>
            <option>Google Business Profile SEO</option>
            <option>Social Media Marketing</option>
            <option>Facebook & Instagram Ads</option>
            <option>Google Ads Management</option>
            <option>Website Development</option>
            <option>E-commerce Development</option>
            <option>Branding & UI/UX Design</option>
            <option>AI Voice Agents & Automation</option>
            <option>Custom Software & App Development</option>
          </select>
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-medium text-[#3B3630]">Monthly / Project Budget</label>
          <select
            value={budget}
            onChange={(e) => setBudget(e.target.value)}
            className="w-full rounded-lg border border-[#D8CEC0] bg-white px-3.5 py-2.5 text-sm text-[#161412] focus:border-[#B48453] focus:outline-none"
          >
            <option>PKR 40,000 - 85,000 / mo</option>
            <option>PKR 85,000 - 165,000 / mo</option>
            <option>PKR 165,000+ / mo</option>
            <option>USD $500 - $1,500 / mo</option>
            <option>USD $1,500+ / mo</option>
            <option>One-Time Custom Project</option>
          </select>
        </div>
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-medium text-[#3B3630]">Project Goals & Requirements</label>
        <textarea
          rows={4}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Tell us about your target market, timeline, and current website or marketing channels..."
          className="w-full rounded-lg border border-[#D8CEC0] bg-white px-3.5 py-2.5 text-sm text-[#161412] focus:border-[#B48453] focus:outline-none"
        />
      </div>

      {error && <p className="text-xs font-medium text-rose-600">{error}</p>}

      <button
        type="submit"
        disabled={loading}
        className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#B48453] px-6 py-3 text-sm font-semibold text-white shadow-sm shadow-[#B48453]/20 hover:bg-[#9A6F42] transition-colors disabled:opacity-60"
      >
        <Send className="h-4 w-4" />
        {loading ? 'Sending Inquiry...' : 'Schedule Discovery Call'}
      </button>
    </form>
  );
}

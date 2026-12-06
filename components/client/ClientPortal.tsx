'use client';

import React, {useCallback, useEffect, useMemo, useState} from 'react';
import Link from 'next/link';
import {useRouter, useSearchParams} from 'next/navigation';
import {AnimatePresence, motion} from 'motion/react';
import {
  AlertTriangle,
  Bell,
  Bot,
  Briefcase,
  Check,
  CheckCircle2,
  CheckSquare,
  ChevronRight,
  Copy,
  CreditCard,
  Download,
  Eye,
  EyeOff,
  FileSignature,
  FileText,
  FolderOpen,
  HelpCircle,
  KeyRound,
  LayoutDashboard,
  Layers,
  LogOut,
  Menu,
  MessageSquare,
  Package,
  Paperclip,
  Send,
  Settings,
  Shield,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import {useAuth} from '@/components/auth/AuthProvider';
import {
  downloadContractPdf,
  downloadInvoicePdf,
  downloadReceiptPdf,
  downloadReportPdf,
} from '@/lib/pdf';

type ClientTab =
  | 'overview'
  | 'business'
  | 'package'
  | 'progress'
  | 'tasks'
  | 'daily-reports'
  | 'weekly-reports'
  | 'monthly-reports'
  | 'payments'
  | 'invoices'
  | 'contracts'
  | 'documents'
  | 'credentials'
  | 'approvals'
  | 'messages'
  | 'support'
  | 'notifications'
  | 'settings';

interface ClientRecord {
  id: string;
  user_id: string;
  full_name: string;
  email: string;
  whatsapp: string;
  country: string;
  city: string;
  address: string;
  business_name: string;
  business_category: string;
  website_url?: string;
  facebook_url?: string;
  instagram_url?: string;
  linkedin_url?: string;
  gmb_url?: string;
  status: string;
  created_at: string;
}

interface SubscriptionRecord {
  id: string;
  package_id: string;
  package_name: string;
  monthly_price: number;
  currency: string;
  billing_frequency: string;
  deposit_percent: number;
  second_payment_days: number;
  deliverables_json: string;
  start_date: string;
  next_renewal_date: string;
  status: string;
}

interface ProjectRecord {
  id: string;
  name: string;
  package_name: string;
  status: string;
  progress_percent: number;
  start_date: string;
  target_end_date: string;
  notes?: string;
}

interface ProjectServiceRecord {
  id: string;
  project_id: string;
  service_name: string;
  status: string;
  progress_percent: number;
  updated_at: string;
}

interface TaskRecord {
  id: string;
  project_id: string;
  service_category: string;
  title: string;
  description: string;
  priority: string;
  status: string;
  due_date: string;
  completed_at?: string;
}

interface InvoiceRecord {
  id: string;
  invoice_number: string;
  package_name: string;
  billing_period: string;
  installment_label: string;
  total_amount: number;
  paid_amount: number;
  currency: string;
  due_date: string;
  status: string;
  notes?: string;
}

interface PaymentRecord {
  id: string;
  invoice_id: string;
  amount: number;
  currency: string;
  method: string;
  transaction_ref: string;
  proof_filename?: string;
  status: string;
  rejection_reason?: string;
  receipt_number?: string;
  verified_at?: string;
  submitted_at: string;
}

interface ContractRecord {
  id: string;
  contract_number: string;
  version: number;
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
  special_requirements?: string;
  duration_months?: number;
  next_renewal_date?: string;
}

interface ReportRecord {
  id: string;
  report_type: 'daily' | 'weekly' | 'monthly';
  report_date: string;
  service_category: string;
  title: string;
  summary: string;
  metrics_json?: string;
  work_completed: string;
  client_notes?: string;
  created_at: string;
}

interface DocumentRecord {
  id: string;
  title: string;
  doc_type: string;
  file_url: string;
  file_name: string;
  created_at: string;
}

interface ApprovalRecord {
  id: string;
  category: string;
  title: string;
  description: string;
  asset_url?: string;
  status: string;
  client_feedback?: string;
  history_json?: string;
  created_at: string;
  updated_at: string;
}

interface NotificationRecord {
  id: string;
  type: string;
  title: string;
  body: string;
  link_url?: string;
  is_read: number;
  created_at: string;
}

interface TicketRecord {
  id: string;
  ticket_number: string;
  subject: string;
  description: string;
  category: string;
  priority: string;
  status: string;
  source: string;
  created_at: string;
}

interface MessageRecord {
  id: string;
  sender_role: string;
  sender_name: string;
  body: string;
  attachment_url?: string;
  attachment_name?: string;
  created_at: string;
}

interface CredentialMeta {
  id: string;
  label: string;
  category: string;
  login_url: string;
  username: string;
  provider: string;
  renewal_date: string;
  notes: string;
  updated_by: string;
  updated_at: string;
}

interface ClientOverviewPayload {
  onboarded: boolean;
  user: {
    id: string;
    email: string;
    full_name: string;
    role: string;
    email_verified: number;
  };
  client: ClientRecord | null;
  assignedManager?: {full_name: string; email: string; role: string} | null;
  subscriptions: SubscriptionRecord[];
  projects: ProjectRecord[];
  projectServices: ProjectServiceRecord[];
  tasks: TaskRecord[];
  invoices: InvoiceRecord[];
  payments: PaymentRecord[];
  contracts: ContractRecord[];
  reports: ReportRecord[];
  documents: DocumentRecord[];
  approvals: ApprovalRecord[];
  notifications: NotificationRecord[];
  tickets: TicketRecord[];
  messages: MessageRecord[];
  paymentMethods: {
    bankTransfer?: {bankName?: string; accountTitle?: string; accountNumber?: string; iban?: string};
    jazzCash?: {accountTitle?: string; number?: string};
    easypaisa?: {accountTitle?: string; number?: string};
  };
  whatsappNumber: string;
  liveAgentOnline: boolean;
}

const NAV_ITEMS: Array<{id: ClientTab; label: string; icon: React.ComponentType<{className?: string}>}> = [
  {id: 'overview', label: 'Overview', icon: LayoutDashboard},
  {id: 'business', label: 'My Business', icon: Briefcase},
  {id: 'package', label: 'My Package', icon: Package},
  {id: 'progress', label: 'Project Progress', icon: Layers},
  {id: 'tasks', label: 'Tasks', icon: CheckSquare},
  {id: 'daily-reports', label: 'Daily Reports', icon: FileText},
  {id: 'weekly-reports', label: 'Weekly Reports', icon: FileText},
  {id: 'monthly-reports', label: 'Monthly Reports', icon: FileText},
  {id: 'payments', label: 'Payments', icon: CreditCard},
  {id: 'invoices', label: 'Invoices', icon: FileText},
  {id: 'contracts', label: 'Contracts', icon: FileSignature},
  {id: 'documents', label: 'Documents', icon: FolderOpen},
  {id: 'credentials', label: 'Credentials Vault', icon: KeyRound},
  {id: 'approvals', label: 'Approvals', icon: CheckCircle2},
  {id: 'messages', label: 'Messages', icon: MessageSquare},
  {id: 'support', label: 'Support & AI', icon: HelpCircle},
  {id: 'notifications', label: 'Notifications', icon: Bell},
  {id: 'settings', label: 'Account Settings', icon: Settings},
];

function statusStyle(status: string) {
  const s = (status || '').toLowerCase();
  if (['active', 'paid', 'verified', 'completed', 'approved', 'resolved', 'closed'].includes(s)) {
    return 'bg-emerald-50 text-emerald-800 border-emerald-200';
  }
  if (['in_progress', 'pending_verification', 'due_soon', 'pending', 'open', 'live'].includes(s)) {
    return 'bg-amber-50 text-amber-800 border-amber-200';
  }
  if (['overdue', 'rejected', 'revision_requested', 'suspended', 'urgent'].includes(s)) {
    return 'bg-rose-50 text-rose-800 border-rose-200';
  }
  return 'bg-[#F5EFE6] text-[#4A453F] border-[#E6DDD0]';
}

function StatusTag({value}: {value: string}) {
  return (
    <span
      className={`inline-block rounded border px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${statusStyle(
        value
      )}`}
    >
      {(value || 'unknown').replace(/_/g, ' ')}
    </span>
  );
}

export function ClientPortal() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const {token, user, authFetch, logout} = useAuth();

  const [tab, setTab] = useState<ClientTab>(() => {
    const qTab = searchParams.get('tab');
    if (qTab === 'reports') return 'daily-reports';
    if (qTab && NAV_ITEMS.some((n) => n.id === qTab)) return qTab as ClientTab;
    return 'overview';
  });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [data, setData] = useState<ClientOverviewPayload | null>(null);
  const [credentials, setCredentials] = useState<CredentialMeta[]>([]);
  const [revealedSecrets, setRevealedSecrets] = useState<Record<string, string>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(() => Boolean(token));
  const [feedbackBanner, setFeedbackBanner] = useState<{type: 'ok' | 'err'; text: string} | null>(null);

  // Payment submission form state
  const [payInvoiceId, setPayInvoiceId] = useState('');
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState<'bank_transfer' | 'jazzcash' | 'easypaisa'>('bank_transfer');
  const [payRef, setPayRef] = useState('');
  const [payProofUrl, setPayProofUrl] = useState('');
  const [payProofName, setPayProofName] = useState('');
  const [submittingPayment, setSubmittingPayment] = useState(false);

  // Credential creation state
  const [credLabel, setCredLabel] = useState('');
  const [credCat, setCredCat] = useState('Domain & Hosting');
  const [credUrl, setCredUrl] = useState('');
  const [credUser, setCredUser] = useState('');
  const [credProvider, setCredProvider] = useState('');
  const [credRenewal, setCredRenewal] = useState('');
  const [credSecret, setCredSecret] = useState('');
  const [credNotes, setCredNotes] = useState('');
  const [savingCred, setSavingCred] = useState(false);

  // Approvals feedback map
  const [approvalFeedback, setApprovalFeedback] = useState<Record<string, string>>({});

  // Document filter
  const [docFilter, setDocFilter] = useState('all');

  // Messaging state
  const [msgText, setMsgText] = useState('');
  const [msgAttachmentUrl, setMsgAttachmentUrl] = useState('');
  const [msgAttachmentName, setMsgAttachmentName] = useState('');
  const [sendingMsg, setSendingMsg] = useState(false);

  // Support ticket state
  const [tktSubject, setTktSubject] = useState('');
  const [tktCategory, setTktCategory] = useState('general');
  const [tktPriority, setTktPriority] = useState<'low' | 'normal' | 'high' | 'urgent'>('normal');
  const [tktDesc, setTktDesc] = useState('');
  const [creatingTicket, setCreatingTicket] = useState(false);

  // Gemini AI Assistant state
  const [aiHistory, setAiHistory] = useState<Array<{role: 'user' | 'model'; text: string}>>([]);
  const [aiInput, setAiInput] = useState('');
  const [aiBusy, setAiBusy] = useState(false);

  const loadWorkspace = useCallback(async () => {
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const [ovRes, crRes] = await Promise.all([
        authFetch('/api/client/overview'),
        authFetch('/api/credentials'),
      ]);
      if (ovRes.ok) {
        const ov: ClientOverviewPayload = await ovRes.json();
        setData(ov);
        if (ov.invoices?.length) {
          const openInv = ov.invoices.find((i) => i.status !== 'paid') || ov.invoices[0];
          setPayInvoiceId((prev) => prev || openInv.id);
          setPayAmount((prev) =>
            prev || String(Math.max(0, Number(openInv.total_amount) - Number(openInv.paid_amount)))
          );
        }
      }
      if (crRes.ok) {
        const cr = await crRes.json();
        setCredentials(cr.credentials || []);
      }
    } finally {
      setLoading(false);
    }
  }, [token, authFetch]);

  useEffect(() => {
    let active = true;
    async function init() {
      if (!token) {
        if (active) setLoading(false);
        return;
      }
      await loadWorkspace();
    }
    void init();
    return () => {
      active = false;
    };
  }, [token, loadWorkspace]);

  const urgentInvoice = useMemo(() => {
    if (!data?.invoices) return null;
    return data.invoices.find((inv) =>
      ['overdue', 'due_today', 'due_soon'].includes(inv.status)
    );
  }, [data]);

  const financialSummary = useMemo(() => {
    const invoices = data?.invoices || [];
    const totalBilled = invoices.reduce((acc, inv) => acc + Number(inv.total_amount || 0), 0);
    const totalPaid = invoices.reduce((acc, inv) => acc + Number(inv.paid_amount || 0), 0);
    const remaining = Math.max(0, totalBilled - totalPaid);
    const nextDue = invoices.find((inv) => inv.status !== 'paid');
    const currency = invoices[0]?.currency || data?.subscriptions?.[0]?.currency || 'PKR';
    return {totalBilled, totalPaid, remaining, nextDue, currency};
  }, [data]);

  const unreadCount = useMemo(
    () => (data?.notifications || []).filter((n) => !n.is_read).length,
    [data]
  );

  function notify(type: 'ok' | 'err', text: string) {
    setFeedbackBanner({type, text});
  }

  function handleProofFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setPayProofName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setPayProofUrl(reader.result);
    };
    reader.readAsDataURL(file);
  }

  function handleMsgFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setMsgAttachmentName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setMsgAttachmentUrl(reader.result);
    };
    reader.readAsDataURL(file);
  }

  async function handleSubmitPayment(e: React.FormEvent) {
    e.preventDefault();
    if (!payInvoiceId || !payAmount || !payRef) return;
    setSubmittingPayment(true);
    try {
      const res = await authFetch('/api/payments', {
        method: 'POST',
        body: JSON.stringify({
          invoiceId: payInvoiceId,
          amount: Number(payAmount),
          method: payMethod,
          transactionRef: payRef,
          proofDataUrl: payProofUrl || undefined,
          proofFilename: payProofName || undefined,
        }),
      });
      const out = await res.json();
      if (!res.ok) throw new Error(out.error || 'Payment submission failed.');
      setPayRef('');
      setPayProofUrl('');
      setPayProofName('');
      notify('ok', out.message || 'Payment proof submitted for finance verification.');
      await loadWorkspace();
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Payment error.');
    } finally {
      setSubmittingPayment(false);
    }
  }

  async function handleStoreCredential(e: React.FormEvent) {
    e.preventDefault();
    setSavingCred(true);
    try {
      const res = await authFetch('/api/credentials', {
        method: 'POST',
        body: JSON.stringify({
          label: credLabel,
          category: credCat,
          loginUrl: credUrl,
          username: credUser,
          provider: credProvider,
          renewalDate: credRenewal,
          secret: credSecret,
          notes: credNotes,
        }),
      });
      const out = await res.json();
      if (!res.ok) throw new Error(out.error || 'Failed to store credential.');
      setCredLabel('');
      setCredUrl('');
      setCredUser('');
      setCredProvider('');
      setCredRenewal('');
      setCredSecret('');
      setCredNotes('');
      notify('ok', 'Credential encrypted with AES-256-GCM and saved to Vault.');
      await loadWorkspace();
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Vault error.');
    } finally {
      setSavingCred(false);
    }
  }

  async function handleRevealCredential(id: string) {
    if (revealedSecrets[id]) {
      setRevealedSecrets((prev) => {
        const next = {...prev};
        delete next[id];
        return next;
      });
      return;
    }
    const res = await authFetch(`/api/credentials/${id}/reveal`, {method: 'POST'});
    const out = await res.json();
    if (res.ok && out.secret) {
      setRevealedSecrets((prev) => ({...prev, [id]: out.secret}));
    } else {
      notify('err', out.error || 'Could not decrypt credential.');
    }
  }

  async function handleCopySecret(id: string, secret: string) {
    try {
      await navigator.clipboard.writeText(secret);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      notify('err', 'Clipboard access denied.');
    }
  }

  async function handleApprovalDecision(id: string, decision: 'approved' | 'revision_requested') {
    const feedback = approvalFeedback[id] || '';
    const res = await authFetch('/api/approvals', {
      method: 'PATCH',
      body: JSON.stringify({id, decision, feedback}),
    });
    const out = await res.json();
    if (res.ok) {
      notify('ok', decision === 'approved' ? 'Deliverable approved.' : 'Revision feedback submitted.');
      await loadWorkspace();
    } else {
      notify('err', out.error || 'Approval update failed.');
    }
  }

  async function handleSendMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!msgText.trim()) return;
    setSendingMsg(true);
    try {
      const res = await authFetch('/api/messages', {
        method: 'POST',
        body: JSON.stringify({
          body: msgText.trim(),
          attachmentUrl: msgAttachmentUrl || undefined,
          attachmentName: msgAttachmentName || undefined,
        }),
      });
      const out = await res.json();
      if (!res.ok) throw new Error(out.error || 'Message failed.');
      setMsgText('');
      setMsgAttachmentUrl('');
      setMsgAttachmentName('');
      await loadWorkspace();
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Message failed.');
    } finally {
      setSendingMsg(false);
    }
  }

  async function handleCreateTicket(e: React.FormEvent) {
    e.preventDefault();
    setCreatingTicket(true);
    try {
      const res = await authFetch('/api/tickets', {
        method: 'POST',
        body: JSON.stringify({
          subject: tktSubject,
          category: tktCategory,
          priority: tktPriority,
          description: tktDesc,
          source: 'portal',
        }),
      });
      const out = await res.json();
      if (!res.ok) throw new Error(out.error || 'Ticket creation failed.');
      setTktSubject('');
      setTktDesc('');
      notify('ok', `Support ticket ${out.ticketNumber} created.`);
      await loadWorkspace();
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Ticket error.');
    } finally {
      setCreatingTicket(false);
    }
  }

  async function handleAskAi(e: React.FormEvent) {
    e.preventDefault();
    if (!aiInput.trim() || aiBusy) return;
    const userMsg = aiInput.trim();
    const nextHistory = [...aiHistory, {role: 'user' as const, text: userMsg}];
    setAiHistory(nextHistory);
    setAiInput('');
    setAiBusy(true);
    try {
      const res = await authFetch('/api/ai/support', {
        method: 'POST',
        body: JSON.stringify({message: userMsg, history: aiHistory}),
      });
      const out = await res.json();
      if (!res.ok) throw new Error(out.error || 'Assistant unavailable.');
      setAiHistory([...nextHistory, {role: 'model', text: out.reply}]);
      if (out.ticketNumber) {
        await loadWorkspace();
      }
    } catch (err) {
      setAiHistory([
        ...nextHistory,
        {
          role: 'model',
          text: err instanceof Error ? err.message : 'Unable to reach AI Support Assistant.',
        },
      ]);
    } finally {
      setAiBusy(false);
    }
  }

  async function handleMarkNotificationsRead(id?: string) {
    await authFetch('/api/notifications', {
      method: 'PATCH',
      body: JSON.stringify(id ? {id} : {markAll: true}),
    });
    await loadWorkspace();
  }

  if (!token) {
    return (
      <div className="min-h-screen bg-[#FAF7F2] px-6 py-20 text-[#161412]">
        <div className="mx-auto max-w-md rounded-2xl border border-[#E6DDD0] bg-white p-8 text-center">
          <Shield className="mx-auto h-10 w-10 text-[#9A6F42]" />
          <h1 className="mt-4 text-xl font-bold text-[#161412]">Client Portal Sign-In Required</h1>
          <p className="mt-2 text-sm text-[#4A453F]">
            Sign in with your client credentials to access your business workspace, reports, invoices, and contracts.
          </p>
          <div className="mt-6 flex flex-col gap-3">
            <Link
              href="/login"
              className="rounded-lg bg-[#B48453] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#9A6F42]"
            >
              Sign In to Client Portal
            </Link>
            <Link
              href="/onboarding"
              className="rounded-lg border border-[#D8CEC0] px-5 py-2.5 text-sm font-medium text-[#161412] hover:bg-[#FAF7F2]"
            >
              Start New Package Onboarding
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF7F2] text-sm text-[#4A453F]">
        Loading your ADGO Digital workspace...
      </div>
    );
  }

  if (data && !data.onboarded) {
    return (
      <div className="min-h-screen bg-[#FAF7F2] px-6 py-20 text-[#161412]">
        <div className="mx-auto max-w-lg rounded-2xl border border-[#E6DDD0] bg-white p-8">
          <h1 className="text-xl font-bold text-[#161412]">Complete Your Business Onboarding</h1>
          <p className="mt-2 text-sm text-[#4A453F]">
            Your account ({user?.email}) is active, but you have not selected a growth package and signed your service agreement yet.
          </p>
          <div className="mt-6 flex gap-3">
            <Link
              href="/onboarding"
              className="rounded-lg bg-[#B48453] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#9A6F42]"
            >
              Continue Onboarding
            </Link>
            <Link
              href="/"
              className="rounded-lg border border-[#D8CEC0] px-5 py-2.5 text-sm text-[#161412] hover:bg-[#FAF7F2]"
            >
              Back to Website
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const client = data?.client;
  const activeSub = data?.subscriptions?.[0];
  const primaryProject = data?.projects?.[0];
  const reportTypeFilter =
    tab === 'daily-reports'
      ? 'daily'
      : tab === 'weekly-reports'
        ? 'weekly'
        : tab === 'monthly-reports'
          ? 'monthly'
          : null;

  return (
    <div className="flex min-h-screen bg-[#FAF7F2] text-[#161412]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-[#2D2720] bg-[#161412] text-[#E6DDD0] lg:flex">
        <div className="flex h-16 items-center justify-between border-b border-[#2D2720] px-5">
          <Link href="/" className="font-bold tracking-tight text-white">
            ADGO <span className="text-[#D4AC7D]">Portal</span>
          </Link>
          <span className="text-[11px] font-medium text-[#A89E92]">CLIENT</span>
        </div>
        <div className="flex-1 overflow-y-auto px-3 py-4">
          <div className="mb-4 rounded-lg border border-[#2D2720] bg-[#221E1A] px-3 py-2.5">
            <div className="truncate text-xs font-semibold text-white">
              {client?.business_name || 'Business Workspace'}
            </div>
            <div className="truncate text-[11px] text-[#A89E92]">{client?.email}</div>
          </div>
          <nav className="space-y-0.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`relative flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-medium transition-colors ${
                    active ? 'text-white' : 'text-[#D8CEC0] hover:bg-[#221E1A] hover:text-white'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="client-nav-active"
                      transition={{type: 'spring', stiffness: 420, damping: 34}}
                      className="absolute inset-0 rounded-lg bg-[#B48453]"
                    />
                  )}
                  <span className="relative z-10 flex items-center gap-2.5">
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </span>
                  {item.id === 'notifications' && unreadCount > 0 && (
                    <span className="relative z-10 font-mono text-[11px] text-amber-300 tabular-nums">
                      {unreadCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>
        <div className="border-t border-[#2D2720] p-3">
          <button
            type="button"
            onClick={() => {
              logout();
              router.push('/login');
            }}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-[#D8CEC0] hover:bg-[#221E1A] hover:text-white"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#161412]/70"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 flex w-72 flex-col bg-[#161412] text-[#E6DDD0]">
            <div className="flex h-16 items-center justify-between border-b border-[#2D2720] px-5">
              <span className="font-bold text-white">ADGO <span className="text-[#D4AC7D]">Client Portal</span></span>
              <button type="button" onClick={() => setMobileMenuOpen(false)}>
                <X className="h-5 w-5 text-[#A89E92]" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-3 py-4">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-xs font-medium ${
                      tab === item.id ? 'bg-[#B48453] text-white' : 'text-[#D8CEC0]'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </button>
                );
              })}
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center justify-between border-b border-[#E6DDD0] bg-white px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-lg border border-[#E6DDD0] p-2 text-[#161412] lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div>
              <h1 className="text-base font-bold text-[#161412]">
                {NAV_ITEMS.find((n) => n.id === tab)?.label}
              </h1>
              <p className="text-xs text-[#5C554D]">
                {client?.business_name} · {activeSub?.package_name || 'Active Workspace'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <a
              href={`https://wa.me/${data?.whatsappNumber || '923336660781'}`}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden rounded-lg border border-[#D8CEC0] px-3 py-1.5 text-xs font-medium text-[#161412] hover:bg-[#FAF7F2] sm:inline-flex"
            >
              WhatsApp Manager
            </a>
            <button
              type="button"
              onClick={() => setTab('notifications')}
              className="relative rounded-lg border border-[#E6DDD0] p-2 text-[#161412] hover:bg-[#FAF7F2]"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded bg-rose-600 text-[10px] font-bold text-white tabular-nums">
                  {unreadCount}
                </span>
              )}
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6">
          {/* Top Payment Due Announcement Banner */}
          {urgentInvoice && (
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950">
              <div className="flex items-center gap-2.5">
                <AlertTriangle className="h-5 w-5 shrink-0 text-amber-700" />
                <div>
                  <span className="font-semibold">Payment Notice:</span> Invoice{' '}
                  <span className="font-mono font-semibold">{urgentInvoice.invoice_number}</span>{' '}
                  for{' '}
                  <span className="font-mono font-semibold tabular-nums">
                    {urgentInvoice.currency}{' '}
                    {Math.max(
                      0,
                      Number(urgentInvoice.total_amount) - Number(urgentInvoice.paid_amount)
                    ).toLocaleString()}
                  </span>{' '}
                  is due on <span className="font-mono">{urgentInvoice.due_date}</span>.
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setPayInvoiceId(urgentInvoice.id);
                  setPayAmount(
                    String(
                      Math.max(
                        0,
                        Number(urgentInvoice.total_amount) - Number(urgentInvoice.paid_amount)
                      )
                    )
                  );
                  setTab('payments');
                }}
                className="rounded-lg bg-amber-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-amber-950"
              >
                Submit Payment Proof
              </button>
            </div>
          )}

          {feedbackBanner && (
            <div
              className={`mb-5 flex items-center justify-between rounded-xl border px-4 py-3 text-sm ${
                feedbackBanner.type === 'ok'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                  : 'border-rose-200 bg-rose-50 text-rose-900'
              }`}
            >
              <span>{feedbackBanner.text}</span>
              <button type="button" onClick={() => setFeedbackBanner(null)}>
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          <AnimatePresence mode="wait">
            <motion.div
              key={tab}
              initial={{opacity: 0, y: 6}}
              animate={{opacity: 1, y: 0}}
              exit={{opacity: 0, y: -4}}
              transition={{duration: 0.16, ease: [0.16, 1, 0.3, 1]}}
            >
              {/* OVERVIEW */}
              {tab === 'overview' && (
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-xl border border-[#E6DDD0] bg-white p-5">
                  <div className="text-xs font-medium text-slate-500">Active Package</div>
                  <div className="mt-1.5 text-lg font-bold text-[#161412]">
                    {activeSub?.package_name || 'Pending Setup'}
                  </div>
                  <div className="mt-2 flex items-center gap-2 text-xs text-slate-600">
                    <StatusTag value={activeSub?.status || 'pending_payment'} />
                    <span className="font-mono tabular-nums">
                      {activeSub?.currency} {Number(activeSub?.monthly_price || 0).toLocaleString()}/mo
                    </span>
                  </div>
                </div>

                <div className="rounded-xl border border-[#E6DDD0] bg-white p-5">
                  <div className="text-xs font-medium text-slate-500">Project Progress</div>
                  <div className="mt-1.5 font-mono text-2xl font-bold text-[#161412] tabular-nums">
                    {primaryProject?.progress_percent || 0}%
                  </div>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded bg-slate-100">
                    <div
                      className="h-full bg-[#B48453]"
                      style={{width: `${primaryProject?.progress_percent || 0}%`}}
                    />
                  </div>
                </div>

                <div className="rounded-xl border border-[#E6DDD0] bg-white p-5">
                  <div className="text-xs font-medium text-slate-500">Total Paid / Balance</div>
                  <div className="mt-1.5 font-mono text-lg font-bold text-emerald-700 tabular-nums">
                    {financialSummary.currency} {financialSummary.totalPaid.toLocaleString()}
                  </div>
                  <div className="mt-1 font-mono text-xs text-slate-600 tabular-nums">
                    Remaining: {financialSummary.currency}{' '}
                    {financialSummary.remaining.toLocaleString()}
                  </div>
                </div>

                <div className="rounded-xl border border-[#E6DDD0] bg-white p-5">
                  <div className="text-xs font-medium text-slate-500">Next Due Date</div>
                  <div className="mt-1.5 font-mono text-lg font-bold text-[#161412] tabular-nums">
                    {financialSummary.nextDue?.due_date || 'All Settled'}
                  </div>
                  <div className="mt-1 text-xs text-slate-600">
                    Manager: {data?.assignedManager?.full_name || 'ADGO Delivery Desk'}
                  </div>
                </div>
              </div>

              <div className="grid gap-6 lg:grid-cols-2">
                <div className="rounded-xl border border-[#E6DDD0] bg-white p-5">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-bold text-[#161412]">Recent Notifications</h2>
                    <button
                      type="button"
                      onClick={() => setTab('notifications')}
                      className="text-xs font-medium text-[#9A6F42] hover:underline"
                    >
                      View all
                    </button>
                  </div>
                  <div className="mt-4 divide-y divide-slate-100">
                    {(data?.notifications || []).slice(0, 5).map((n) => (
                      <div key={n.id} className="py-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-slate-900">{n.title}</span>
                          <span className="font-mono text-[11px] text-slate-400">
                            {n.created_at.slice(0, 10)}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-600">{n.body}</p>
                      </div>
                    ))}
                    {(!data?.notifications || data.notifications.length === 0) && (
                      <p className="py-4 text-xs text-slate-500">No notifications yet.</p>
                    )}
                  </div>
                </div>

                <div className="rounded-xl border border-[#E6DDD0] bg-white p-5">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-bold text-[#161412]">Service Tracks</h2>
                    <button
                      type="button"
                      onClick={() => setTab('progress')}
                      className="text-xs font-medium text-[#9A6F42] hover:underline"
                    >
                      Full tracker
                    </button>
                  </div>
                  <div className="mt-4 space-y-3">
                    {(data?.projectServices || []).slice(0, 5).map((ps) => (
                      <div key={ps.id}>
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-slate-800">{ps.service_name}</span>
                          <span className="font-mono text-slate-600 tabular-nums">
                            {ps.progress_percent}%
                          </span>
                        </div>
                        <div className="mt-1 h-1.5 w-full rounded bg-slate-100">
                          <div
                            className="h-full rounded bg-[#B48453]"
                            style={{width: `${ps.progress_percent}%`}}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* MY BUSINESS */}
          {tab === 'business' && client && (
            <div className="rounded-xl border border-[#E6DDD0] bg-white p-6">
              <h2 className="text-base font-bold text-[#161412]">Registered Business Profile</h2>
              <dl className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {[
                  ['Business Name', client.business_name],
                  ['Industry / Category', client.business_category],
                  ['Primary Contact', client.full_name],
                  ['Email', client.email],
                  ['WhatsApp', client.whatsapp],
                  ['Location', `${client.city}, ${client.country}`],
                  ['Street Address', client.address],
                  ['Website', client.website_url || 'Not provided'],
                  ['Facebook', client.facebook_url || 'Not provided'],
                  ['Instagram', client.instagram_url || 'Not provided'],
                  ['LinkedIn', client.linkedin_url || 'Not provided'],
                  ['Google Business Profile', client.gmb_url || 'Not provided'],
                ].map(([label, val]) => (
                  <div key={label} className="border-b border-slate-100 pb-3">
                    <dt className="text-xs text-slate-500">{label}</dt>
                    <dd className="mt-1 text-sm font-medium text-slate-900 break-words">{val}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}

          {/* MY PACKAGE */}
          {tab === 'package' && (
            <div className="space-y-4">
              {(data?.subscriptions || []).map((sub) => {
                let deliverables: string[] = [];
                try {
                  deliverables = JSON.parse(sub.deliverables_json || '[]');
                } catch {
                  deliverables = [];
                }
                return (
                  <div key={sub.id} className="rounded-xl border border-[#E6DDD0] bg-white p-6">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <StatusTag value={sub.status} />
                        <h2 className="mt-2 text-xl font-bold text-[#161412]">{sub.package_name}</h2>
                        <p className="mt-1 font-mono text-sm text-slate-600 tabular-nums">
                          {sub.currency} {Number(sub.monthly_price).toLocaleString()} / {sub.billing_frequency} · Deposit{' '}
                          {sub.deposit_percent}% upfront · Balance in {sub.second_payment_days} days
                        </p>
                      </div>
                      <div className="text-right font-mono text-xs text-slate-600 tabular-nums">
                        <div>Start: {sub.start_date}</div>
                        <div className="mt-1">Renewal: {sub.next_renewal_date}</div>
                      </div>
                    </div>
                    <div className="mt-6 border-t border-slate-100 pt-5">
                      <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Included Deliverables
                      </h3>
                      <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                        {deliverables.map((d) => (
                          <li key={d} className="flex items-start gap-2 text-sm text-slate-700">
                            <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                            <span>{d}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* PROJECT PROGRESS */}
          {tab === 'progress' && (
            <div className="space-y-5">
              {(data?.projects || []).map((pr) => (
                <div key={pr.id} className="rounded-xl border border-[#E6DDD0] bg-white p-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-lg font-bold text-[#161412]">{pr.name}</h2>
                      <p className="text-xs text-slate-500">
                        {pr.start_date} to {pr.target_end_date}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <StatusTag value={pr.status} />
                      <span className="font-mono text-lg font-bold text-[#161412] tabular-nums">
                        {pr.progress_percent}%
                      </span>
                    </div>
                  </div>
                  <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {(data?.projectServices || [])
                      .filter((ps) => ps.project_id === pr.id)
                      .map((ps) => (
                        <div key={ps.id} className="rounded-lg border border-[#E6DDD0] bg-slate-50 p-4">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-slate-900">
                              {ps.service_name}
                            </span>
                            <StatusTag value={ps.status} />
                          </div>
                          <div className="mt-3 flex items-center justify-between text-xs text-slate-600">
                            <span>Completion</span>
                            <span className="font-mono tabular-nums">{ps.progress_percent}%</span>
                          </div>
                          <div className="mt-1.5 h-1.5 w-full rounded bg-slate-200">
                            <div
                              className="h-full rounded bg-[#B48453]"
                              style={{width: `${ps.progress_percent}%`}}
                            />
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* TASKS */}
          {tab === 'tasks' && (
            <div className="overflow-x-auto rounded-xl border border-[#E6DDD0] bg-white">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#E6DDD0] bg-slate-50 text-xs font-semibold text-slate-600">
                  <tr>
                    <th className="px-4 py-3">Task</th>
                    <th className="px-4 py-3">Service</th>
                    <th className="px-4 py-3">Priority</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Due Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(data?.tasks || []).map((t) => (
                    <tr key={t.id}>
                      <td className="px-4 py-3">
                        <div className="font-medium text-[#161412]">{t.title}</div>
                        <div className="text-xs text-slate-500">{t.description}</div>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-700">{t.service_category}</td>
                      <td className="px-4 py-3">
                        <StatusTag value={t.priority} />
                      </td>
                      <td className="px-4 py-3">
                        <StatusTag value={t.status} />
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-600 tabular-nums">
                        {t.due_date}
                      </td>
                    </tr>
                  ))}
                  {(!data?.tasks || data.tasks.length === 0) && (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-xs text-slate-500">
                        No tasks assigned yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* DAILY / WEEKLY / MONTHLY REPORTS */}
          {reportTypeFilter && (
            <div className="space-y-4">
              {(data?.reports || [])
                .filter((r) => r.report_type === reportTypeFilter)
                .map((rep) => (
                  <div key={rep.id} className="rounded-xl border border-[#E6DDD0] bg-white p-6">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2 text-xs text-slate-500">
                          <span className="font-mono">{rep.report_date}</span>
                          <span>·</span>
                          <span>{rep.service_category}</span>
                        </div>
                        <h3 className="mt-1 text-base font-bold text-[#161412]">{rep.title}</h3>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          downloadReportPdf({
                            title: rep.title,
                            report_type: rep.report_type,
                            report_date: rep.report_date,
                            service_category: rep.service_category,
                            summary: rep.summary,
                            work_completed: rep.work_completed,
                            client_notes: rep.client_notes,
                            business_name: client?.business_name || 'Client',
                          })
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Download PDF
                      </button>
                    </div>
                    <p className="mt-3 text-sm text-slate-700">{rep.summary}</p>
                    <div className="mt-4 grid gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2">
                      <div>
                        <div className="text-xs font-semibold text-slate-500">Work Completed</div>
                        <p className="mt-1 whitespace-pre-line text-xs text-slate-700">
                          {rep.work_completed}
                        </p>
                      </div>
                      <div>
                        <div className="text-xs font-semibold text-slate-500">Next Steps & Notes</div>
                        <p className="mt-1 whitespace-pre-line text-xs text-slate-700">
                          {rep.client_notes || 'On track for upcoming milestones.'}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              {(data?.reports || []).filter((r) => r.report_type === reportTypeFilter).length === 0 && (
                <div className="rounded-xl border border-[#E6DDD0] bg-white p-8 text-center text-sm text-slate-500">
                  No published {reportTypeFilter} reports yet. Published agency reports appear here automatically.
                </div>
              )}
            </div>
          )}

          {/* PAYMENTS */}
          {tab === 'payments' && (
            <div className="grid gap-6 lg:grid-cols-5">
              <div className="space-y-4 lg:col-span-2">
                <div className="rounded-xl border border-[#E6DDD0] bg-white p-5">
                  <h2 className="text-sm font-bold text-[#161412]">ADGO Official Payment Accounts</h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Transfer via Bank, JazzCash, or Easypaisa, then submit your proof for finance verification.
                  </p>
                  <div className="mt-4 space-y-2.5 text-xs">
                    <div className="rounded-lg border border-[#E6DDD0] bg-slate-50 p-3">
                      <div className="font-semibold text-slate-900">
                        {data?.paymentMethods?.bankTransfer?.bankName || 'Corporate Bank Account'}
                      </div>
                      <div className="mt-0.5 text-slate-600">
                        Title: {data?.paymentMethods?.bankTransfer?.accountTitle || 'ADGO Digital (Pvt) Ltd'}
                      </div>
                      <div className="font-mono text-slate-700">
                        Account / IBAN: {data?.paymentMethods?.bankTransfer?.accountNumber || 'Configure in Admin'}
                      </div>
                    </div>
                    <div className="rounded-lg border border-[#E6DDD0] bg-slate-50 p-3">
                      <div className="font-semibold text-slate-900">Mobile Wallets</div>
                      <div className="mt-0.5 font-mono text-slate-700">
                        JazzCash: {data?.paymentMethods?.jazzCash?.number || '+92 333 6660781'}
                      </div>
                      <div className="font-mono text-slate-700">
                        Easypaisa: {data?.paymentMethods?.easypaisa?.number || '+92 333 6660781'}
                      </div>
                    </div>
                  </div>
                </div>

                <form
                  onSubmit={handleSubmitPayment}
                  className="rounded-xl border border-[#E6DDD0] bg-white p-5 space-y-3.5"
                >
                  <h2 className="text-sm font-bold text-[#161412]">Submit Manual Payment Proof</h2>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">Select Invoice</label>
                    <select
                      value={payInvoiceId}
                      onChange={(e) => {
                        const inv = data?.invoices.find((i) => i.id === e.target.value);
                        setPayInvoiceId(e.target.value);
                        if (inv) {
                          setPayAmount(
                            String(Math.max(0, Number(inv.total_amount) - Number(inv.paid_amount)))
                          );
                        }
                      }}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                    >
                      {(data?.invoices || []).map((inv) => (
                        <option key={inv.id} value={inv.id}>
                          {inv.invoice_number} — {inv.installment_label} ({inv.currency}{' '}
                          {Number(inv.total_amount).toLocaleString()})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-700">Amount</label>
                      <input
                        type="number"
                        required
                        min={1}
                        value={payAmount}
                        onChange={(e) => setPayAmount(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-700">Method</label>
                      <select
                        value={payMethod}
                        onChange={(e) =>
                          setPayMethod(e.target.value as 'bank_transfer' | 'jazzcash' | 'easypaisa')
                        }
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                      >
                        <option value="bank_transfer">Bank Transfer</option>
                        <option value="jazzcash">JazzCash</option>
                        <option value="easypaisa">Easypaisa</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Transaction ID / Reference Number
                    </label>
                    <input
                      type="text"
                      required
                      value={payRef}
                      onChange={(e) => setPayRef(e.target.value)}
                      placeholder="TID / IBFT Reference"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Screenshot / Receipt Upload
                    </label>
                    <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3 py-2.5 text-xs text-slate-600 hover:bg-slate-100">
                      <Upload className="h-4 w-4 text-slate-500" />
                      <span>{payProofName || 'Attach payment screenshot (PNG/JPG/PDF)'}</span>
                      <input type="file" accept="image/*,.pdf" onChange={handleProofFileChange} className="hidden" />
                    </label>
                  </div>
                  <button
                    type="submit"
                    disabled={submittingPayment}
                    className="w-full rounded-lg bg-[#B48453] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#9A6F42] disabled:opacity-60"
                  >
                    {submittingPayment ? 'Submitting...' : 'Submit for Finance Verification'}
                  </button>
                </form>
              </div>

              <div className="rounded-xl border border-[#E6DDD0] bg-white p-5 lg:col-span-3">
                <h2 className="text-sm font-bold text-[#161412]">Payment Submissions & Verified Receipts</h2>
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-[#E6DDD0] bg-slate-50 font-semibold text-slate-600">
                      <tr>
                        <th className="px-3 py-2.5">Date</th>
                        <th className="px-3 py-2.5">Method / Ref</th>
                        <th className="px-3 py-2.5">Amount</th>
                        <th className="px-3 py-2.5">Status</th>
                        <th className="px-3 py-2.5">Receipt</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(data?.payments || []).map((p) => {
                        const inv = data?.invoices.find((i) => i.id === p.invoice_id);
                        return (
                          <tr key={p.id}>
                            <td className="px-3 py-3 font-mono tabular-nums">
                              {p.submitted_at.slice(0, 10)}
                            </td>
                            <td className="px-3 py-3">
                              <div className="font-medium uppercase">{p.method.replace(/_/g, ' ')}</div>
                              <div className="font-mono text-slate-500">{p.transaction_ref}</div>
                            </td>
                            <td className="px-3 py-3 font-mono font-semibold tabular-nums">
                              {p.currency} {Number(p.amount).toLocaleString()}
                            </td>
                            <td className="px-3 py-3">
                              <StatusTag value={p.status} />
                              {p.rejection_reason && (
                                <div className="mt-1 text-[11px] text-rose-600">{p.rejection_reason}</div>
                              )}
                            </td>
                            <td className="px-3 py-3">
                              {p.status === 'verified' && p.receipt_number ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    downloadReceiptPdf({
                                      receipt_number: p.receipt_number!,
                                      amount: p.amount,
                                      currency: p.currency,
                                      method: p.method,
                                      transaction_ref: p.transaction_ref,
                                      verified_at: p.verified_at || p.submitted_at,
                                      business_name: client?.business_name || '',
                                      client_name: client?.full_name || '',
                                      invoice_number: inv?.invoice_number || 'INV',
                                    })
                                  }
                                  className="inline-flex items-center gap-1 rounded border border-slate-300 px-2 py-1 font-medium text-slate-700 hover:bg-slate-50"
                                >
                                  <Download className="h-3 w-3" />
                                  {p.receipt_number}
                                </button>
                              ) : (
                                <span className="text-slate-400">Pending</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                      {(!data?.payments || data.payments.length === 0) && (
                        <tr>
                          <td colSpan={5} className="px-3 py-8 text-center text-slate-500">
                            No payment submissions yet.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* INVOICES */}
          {tab === 'invoices' && (
            <div className="overflow-x-auto rounded-xl border border-[#E6DDD0] bg-white">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#E6DDD0] bg-slate-50 text-xs font-semibold text-slate-600">
                  <tr>
                    <th className="px-4 py-3">Invoice</th>
                    <th className="px-4 py-3">Description</th>
                    <th className="px-4 py-3">Total</th>
                    <th className="px-4 py-3">Paid</th>
                    <th className="px-4 py-3">Due Date</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(data?.invoices || []).map((inv) => (
                    <tr key={inv.id}>
                      <td className="px-4 py-3 font-mono text-xs font-bold text-[#161412]">
                        {inv.invoice_number}
                      </td>
                      <td className="px-4 py-3">
                        <div className="text-xs font-semibold text-slate-900">{inv.package_name}</div>
                        <div className="text-xs text-slate-500">
                          {inv.installment_label} · {inv.billing_period}
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs tabular-nums">
                        {inv.currency} {Number(inv.total_amount).toLocaleString()}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-emerald-700 tabular-nums">
                        {inv.currency} {Number(inv.paid_amount).toLocaleString()}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs tabular-nums">{inv.due_date}</td>
                      <td className="px-4 py-3">
                        <StatusTag value={inv.status} />
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              downloadInvoicePdf({
                                ...inv,
                                client_name: client?.full_name || '',
                                business_name: client?.business_name || '',
                                client_email: client?.email || '',
                                client_whatsapp: client?.whatsapp || '',
                                client_address: [client?.address, client?.city, client?.country]
                                  .filter(Boolean)
                                  .join(', '),
                              })
                            }
                            className="inline-flex items-center gap-1 rounded border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            <Download className="h-3 w-3" />
                            PDF
                          </button>
                          {inv.status !== 'paid' && (
                            <button
                              type="button"
                              onClick={() => {
                                setPayInvoiceId(inv.id);
                                setPayAmount(
                                  String(Math.max(0, Number(inv.total_amount) - Number(inv.paid_amount)))
                                );
                                setTab('payments');
                              }}
                              className="rounded bg-[#B48453] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#9A6F42]"
                            >
                              Pay
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* CONTRACTS */}
          {tab === 'contracts' && (
            <div className="space-y-4">
              {(data?.contracts || []).map((c) => {
                let deliverables: string[] = [];
                try {
                  deliverables = JSON.parse(c.deliverables_json || '[]');
                } catch {
                  deliverables = [];
                }
                return (
                  <div key={c.id} className="rounded-xl border border-[#E6DDD0] bg-white p-6">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold text-slate-900">
                            {c.contract_number}
                          </span>
                          <StatusTag value={c.status} />
                        </div>
                        <h2 className="mt-1 text-lg font-bold text-[#161412]">
                          {c.package_name} Service Agreement (v{c.version})
                        </h2>
                        <p className="text-xs text-slate-500">
                          Signed by {c.signer_name} on {c.signed_at.slice(0, 10)} · IP {c.signer_ip}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          downloadContractPdf({
                            contract_number: c.contract_number,
                            version: c.version,
                            package_name: c.package_name,
                            monthly_price: c.monthly_price,
                            currency: c.currency,
                            payment_terms: c.payment_terms,
                            deliverables,
                            start_date: c.start_date,
                            body_text: c.body_text,
                            signer_name: c.signer_name,
                            signature_data_url: c.signature_data_url,
                            signed_at: c.signed_at,
                            signer_ip: c.signer_ip,
                            client_name: client?.full_name || '',
                            business_name: client?.business_name || '',
                            client_email: client?.email || '',
                            client_whatsapp: client?.whatsapp || '',
                            client_address: [client?.address, client?.city, client?.country]
                              .filter(Boolean)
                              .join(', '),
                            special_requirements: c.special_requirements || '',
                            duration_months: c.duration_months,
                            next_renewal_date: c.next_renewal_date,
                          })
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#161412] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2A2520]"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Download Signed PDF
                      </button>
                    </div>
                    <pre className="mt-5 max-h-64 overflow-y-auto whitespace-pre-wrap rounded-lg border border-[#E6DDD0] bg-slate-50 p-4 font-sans text-xs leading-relaxed text-slate-700">
                      {c.body_text}
                    </pre>
                  </div>
                );
              })}
            </div>
          )}

          {/* DOCUMENTS */}
          {tab === 'documents' && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                {['all', 'contract', 'receipt', 'report', 'project_file'].map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setDocFilter(f)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-medium uppercase ${
                      docFilter === f
                        ? 'border-[#B48453] bg-[#B48453] text-white'
                        : 'border-[#E6DDD0] bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {f.replace(/_/g, ' ')}
                  </button>
                ))}
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {(data?.documents || [])
                  .filter((d) => docFilter === 'all' || d.doc_type === docFilter)
                  .map((doc) => (
                    <div key={doc.id} className="rounded-xl border border-[#E6DDD0] bg-white p-4">
                      <StatusTag value={doc.doc_type} />
                      <h3 className="mt-2 text-sm font-bold text-[#161412]">{doc.title}</h3>
                      <p className="mt-1 font-mono text-xs text-slate-500">{doc.file_name}</p>
                      <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
                        <span className="font-mono text-slate-400">{doc.created_at.slice(0, 10)}</span>
                        {doc.doc_type === 'contract' && data?.contracts?.[0] ? (
                          <button
                            type="button"
                            onClick={() => setTab('contracts')}
                            className="font-semibold text-[#9A6F42] hover:underline"
                          >
                            Open Contract
                          </button>
                        ) : doc.doc_type === 'receipt' ? (
                          <button
                            type="button"
                            onClick={() => setTab('payments')}
                            className="font-semibold text-[#9A6F42] hover:underline"
                          >
                            Open Receipts
                          </button>
                        ) : (
                          <a
                            href={doc.file_url || '#'}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-semibold text-[#9A6F42] hover:underline"
                          >
                            View File
                          </a>
                        )}
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* CREDENTIALS VAULT */}
          {tab === 'credentials' && (
            <div className="grid gap-6 lg:grid-cols-5">
              <form
                onSubmit={handleStoreCredential}
                className="space-y-3.5 rounded-xl border border-[#E6DDD0] bg-white p-5 lg:col-span-2"
              >
                <div className="flex items-center gap-2">
                  <KeyRound className="h-4 w-4 text-[#9A6F42]" />
                  <h2 className="text-sm font-bold text-[#161412]">Add Encrypted Credential</h2>
                </div>
                <p className="text-xs text-slate-500">
                  Secrets are encrypted server-side with AES-256-GCM before database storage.
                </p>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Label</label>
                  <input
                    type="text"
                    required
                    value={credLabel}
                    onChange={(e) => setCredLabel(e.target.value)}
                    placeholder="e.g., Primary Domain Registrar"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Category</label>
                  <select
                    value={credCat}
                    onChange={(e) => setCredCat(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  >
                    <option>Domain & Hosting</option>
                    <option>Website Admin</option>
                    <option>Meta / Social</option>
                    <option>Google Ads & Analytics</option>
                    <option>Email / SMTP</option>
                    <option>API & Payment</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">Provider</label>
                    <input
                      type="text"
                      value={credProvider}
                      onChange={(e) => setCredProvider(e.target.value)}
                      placeholder="Namecheap / Hostinger"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">Renewal Date</label>
                    <input
                      type="date"
                      value={credRenewal}
                      onChange={(e) => setCredRenewal(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Login URL</label>
                  <input
                    type="text"
                    value={credUrl}
                    onChange={(e) => setCredUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Username / Email</label>
                  <input
                    type="text"
                    value={credUser}
                    onChange={(e) => setCredUser(e.target.value)}
                    placeholder="admin@yourdomain.com"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Password / API Secret
                  </label>
                  <input
                    type="password"
                    required
                    value={credSecret}
                    onChange={(e) => setCredSecret(e.target.value)}
                    placeholder="Encrypted immediately upon save"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Notes</label>
                  <input
                    type="text"
                    value={credNotes}
                    onChange={(e) => setCredNotes(e.target.value)}
                    placeholder="2FA backup instructions or scope"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>
                <button
                  type="submit"
                  disabled={savingCred}
                  className="w-full rounded-lg bg-[#161412] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#2A2520] disabled:opacity-60"
                >
                  {savingCred ? 'Encrypting...' : 'Encrypt & Store Credential'}
                </button>
              </form>

              <div className="space-y-3 lg:col-span-3">
                {credentials.map((cred) => {
                  const plain = revealedSecrets[cred.id];
                  return (
                    <div key={cred.id} className="rounded-xl border border-[#E6DDD0] bg-white p-5">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <span className="text-[11px] font-semibold uppercase tracking-wide text-[#9A6F42]">
                            {cred.category}
                          </span>
                          <h3 className="mt-0.5 text-sm font-bold text-[#161412]">{cred.label}</h3>
                          <p className="text-xs text-slate-500">
                            {cred.provider || 'Custom'} · User: {cred.username || 'N/A'}
                            {cred.renewal_date ? ` · Renews ${cred.renewal_date}` : ''}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleRevealCredential(cred.id)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            {plain ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                            {plain ? 'Hide' : 'Reveal'}
                          </button>
                          {plain && (
                            <button
                              type="button"
                              onClick={() => handleCopySecret(cred.id, plain)}
                              className="inline-flex items-center gap-1 rounded-lg bg-[#B48453] px-3 py-1.5 text-xs font-semibold text-white"
                            >
                              <Copy className="h-3.5 w-3.5" />
                              {copiedId === cred.id ? 'Copied' : 'Copy'}
                            </button>
                          )}
                        </div>
                      </div>
                      {plain && (
                        <div className="mt-3 rounded-lg border border-[#E6DDD0] bg-[#161412] px-3.5 py-2 font-mono text-xs text-emerald-300">
                          {plain}
                        </div>
                      )}
                      {cred.login_url && (
                        <div className="mt-2 text-xs text-slate-500">
                          Login URL:{' '}
                          <a
                            href={cred.login_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[#9A6F42] hover:underline"
                          >
                            {cred.login_url}
                          </a>
                        </div>
                      )}
                    </div>
                  );
                })}
                {credentials.length === 0 && (
                  <div className="rounded-xl border border-[#E6DDD0] bg-white p-8 text-center text-sm text-slate-500">
                    No credentials stored yet. Share domain, WordPress, Meta, or Google logins securely using the Vault form.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* APPROVALS */}
          {tab === 'approvals' && (
            <div className="space-y-4">
              {(data?.approvals || []).map((apr) => {
                let history: Array<{action: string; actor: string; timestamp: string; note?: string}> = [];
                try {
                  history = JSON.parse(apr.history_json || '[]');
                } catch {
                  history = [];
                }
                return (
                  <div key={apr.id} className="rounded-xl border border-[#E6DDD0] bg-white p-6">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <StatusTag value={apr.status} />
                        <h3 className="mt-2 text-base font-bold text-[#161412]">{apr.title}</h3>
                        <p className="mt-1 text-sm text-slate-600">{apr.description}</p>
                        {apr.asset_url && (
                          <a
                            href={apr.asset_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#9A6F42] hover:underline"
                          >
                            Inspect Deliverable Preview <ChevronRight className="h-3.5 w-3.5" />
                          </a>
                        )}
                      </div>
                      <span className="font-mono text-xs text-slate-400">{apr.created_at.slice(0, 10)}</span>
                    </div>

                    <div className="mt-4 flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row">
                      <input
                        type="text"
                        value={approvalFeedback[apr.id] ?? apr.client_feedback ?? ''}
                        onChange={(e) =>
                          setApprovalFeedback((prev) => ({...prev, [apr.id]: e.target.value}))
                        }
                        placeholder="Optional approval comment or revision instructions..."
                        className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs"
                      />
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => handleApprovalDecision(apr.id, 'approved')}
                          className="rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => handleApprovalDecision(apr.id, 'revision_requested')}
                          className="rounded-lg border border-rose-300 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-800 hover:bg-rose-100"
                        >
                          Request Revision
                        </button>
                      </div>
                    </div>

                    {history.length > 0 && (
                      <div className="mt-3 text-[11px] text-slate-500">
                        History:{' '}
                        {history
                          .map((h) => `${h.action} by ${h.actor} (${h.timestamp.slice(0, 10)})`)
                          .join(' · ')}
                      </div>
                    )}
                  </div>
                );
              })}
              {(!data?.approvals || data.approvals.length === 0) && (
                <div className="rounded-xl border border-[#E6DDD0] bg-white p-8 text-center text-sm text-slate-500">
                  No deliverables awaiting your approval right now.
                </div>
              )}
            </div>
          )}

          {/* MESSAGES */}
          {tab === 'messages' && (
            <div className="flex h-[560px] flex-col rounded-xl border border-[#E6DDD0] bg-white">
              <div className="border-b border-[#E6DDD0] px-5 py-3.5">
                <h2 className="text-sm font-bold text-[#161412]">Direct Agency Communication Channel</h2>
                <p className="text-xs text-slate-500">
                  Private 1:1 thread with your ADGO Digital Project Manager & Specialist Team.
                </p>
              </div>
              <div className="flex-1 space-y-3 overflow-y-auto p-5">
                {(data?.messages || []).map((m) => {
                  const mine = m.sender_role === 'client';
                  return (
                    <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                      <div
                        className={`max-w-lg rounded-xl border px-4 py-3 text-sm ${
                          mine
                            ? 'border-[#B48453] bg-[#B48453] text-white'
                            : 'border-[#E6DDD0] bg-slate-50 text-slate-900'
                        }`}
                      >
                        <div className="flex items-center gap-2 text-[11px] opacity-80">
                          <span className="font-semibold">{m.sender_name}</span>
                          <span>·</span>
                          <span className="font-mono">{m.created_at.slice(0, 16).replace('T', ' ')}</span>
                        </div>
                        <p className="mt-1 whitespace-pre-wrap">{m.body}</p>
                        {m.attachment_url && (
                          <a
                            href={m.attachment_url}
                            download={m.attachment_name || 'attachment'}
                            className="mt-2 inline-flex items-center gap-1 text-xs underline"
                          >
                            <Paperclip className="h-3.5 w-3.5" />
                            {m.attachment_name || 'Download attachment'}
                          </a>
                        )}
                      </div>
                    </div>
                  );
                })}
                {(!data?.messages || data.messages.length === 0) && (
                  <p className="text-center text-xs text-slate-500">
                    Start a conversation with your assigned agency team below.
                  </p>
                )}
              </div>
              <form
                onSubmit={handleSendMessage}
                className="flex flex-wrap items-center gap-2 border-t border-[#E6DDD0] p-3.5"
              >
                <label className="cursor-pointer rounded-lg border border-slate-300 p-2 text-slate-600 hover:bg-slate-50">
                  <Paperclip className="h-4 w-4" />
                  <input type="file" onChange={handleMsgFileChange} className="hidden" />
                </label>
                <input
                  type="text"
                  value={msgText}
                  onChange={(e) => setMsgText(e.target.value)}
                  placeholder={
                    msgAttachmentName
                      ? `Attached: ${msgAttachmentName} — Write message...`
                      : 'Write a message to your agency manager...'
                  }
                  className="flex-1 rounded-lg border border-slate-300 px-3.5 py-2 text-xs"
                />
                <button
                  type="submit"
                  disabled={sendingMsg}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#B48453] px-4 py-2 text-xs font-semibold text-white hover:bg-[#9A6F42]"
                >
                  <Send className="h-3.5 w-3.5" />
                  Send
                </button>
              </form>
            </div>
          )}

          {/* SUPPORT + GEMINI AI */}
          {tab === 'support' && (
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="flex h-[540px] flex-col rounded-xl border border-[#E6DDD0] bg-white">
                <div className="flex items-center justify-between border-b border-[#E6DDD0] px-5 py-3.5">
                  <div className="flex items-center gap-2">
                    <Bot className="h-4 w-4 text-[#9A6F42]" />
                    <h2 className="text-sm font-bold text-[#161412]">ADGO AI Support Assistant</h2>
                  </div>
                  <span className="text-xs font-medium text-slate-600">
                    {data?.liveAgentOnline ? 'Human Desk Online' : '24/7 AI + Ticket Escalation'}
                  </span>
                </div>
                <div className="flex-1 space-y-3 overflow-y-auto p-5">
                  {aiHistory.length === 0 && (
                    <div className="rounded-lg border border-[#E6DDD0] bg-slate-50 p-4 text-xs text-slate-700">
                      <Sparkles className="mb-1.5 h-4 w-4 text-[#9A6F42]" />
                      Ask about your active package, payment status, upcoming invoice due dates, project milestones, or request escalation to a human support ticket.
                    </div>
                  )}
                  {aiHistory.map((m, idx) => (
                    <div
                      key={idx}
                      className={`rounded-xl px-4 py-3 text-xs leading-relaxed ${
                        m.role === 'user'
                          ? 'ml-8 bg-[#161412] text-white'
                          : 'mr-8 border border-[#E6DDD0] bg-slate-50 text-slate-800'
                      }`}
                    >
                      <p className="whitespace-pre-wrap">{m.text}</p>
                    </div>
                  ))}
                  {aiBusy && (
                    <div className="text-xs text-slate-500">Checking your account context...</div>
                  )}
                </div>
                <form onSubmit={handleAskAi} className="flex gap-2 border-t border-[#E6DDD0] p-3.5">
                  <input
                    type="text"
                    value={aiInput}
                    onChange={(e) => setAiInput(e.target.value)}
                    placeholder="Ask AI Support or request a ticket escalation..."
                    className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                  <button
                    type="submit"
                    disabled={aiBusy}
                    className="rounded-lg bg-[#B48453] px-4 py-2 text-xs font-semibold text-white hover:bg-[#9A6F42] disabled:opacity-60"
                  >
                    Ask
                  </button>
                </form>
              </div>

              <div className="space-y-5">
                <form
                  onSubmit={handleCreateTicket}
                  className="space-y-3 rounded-xl border border-[#E6DDD0] bg-white p-5"
                >
                  <h2 className="text-sm font-bold text-[#161412]">Open Formal Support Ticket</h2>
                  <input
                    type="text"
                    required
                    value={tktSubject}
                    onChange={(e) => setTktSubject(e.target.value)}
                    placeholder="Ticket Subject"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <select
                      value={tktCategory}
                      onChange={(e) => setTktCategory(e.target.value)}
                      className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                    >
                      <option value="general">General Support</option>
                      <option value="billing">Billing & Invoices</option>
                      <option value="seo">SEO & GMB</option>
                      <option value="ads">Paid Ads</option>
                      <option value="technical">Website / Technical</option>
                    </select>
                    <select
                      value={tktPriority}
                      onChange={(e) =>
                        setTktPriority(e.target.value as 'low' | 'normal' | 'high' | 'urgent')
                      }
                      className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                    >
                      <option value="low">Low Priority</option>
                      <option value="normal">Normal Priority</option>
                      <option value="high">High Priority</option>
                      <option value="urgent">Urgent</option>
                    </select>
                  </div>
                  <textarea
                    required
                    rows={3}
                    value={tktDesc}
                    onChange={(e) => setTktDesc(e.target.value)}
                    placeholder="Describe what you need help with..."
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                  <button
                    type="submit"
                    disabled={creatingTicket}
                    className="rounded-lg bg-[#161412] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2A2520]"
                  >
                    {creatingTicket ? 'Submitting...' : 'Create Support Ticket'}
                  </button>
                </form>

                <div className="rounded-xl border border-[#E6DDD0] bg-white p-5">
                  <h2 className="text-sm font-bold text-[#161412]">Your Support Tickets</h2>
                  <div className="mt-3 divide-y divide-slate-100">
                    {(data?.tickets || []).map((t) => (
                      <div key={t.id} className="py-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-xs font-bold text-slate-900">
                            {t.ticket_number}
                          </span>
                          <StatusTag value={t.status} />
                        </div>
                        <div className="mt-1 text-xs font-semibold text-slate-900">{t.subject}</div>
                        <p className="mt-0.5 text-xs text-slate-600">{t.description}</p>
                      </div>
                    ))}
                    {(!data?.tickets || data.tickets.length === 0) && (
                      <p className="py-3 text-xs text-slate-500">No support tickets logged.</p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* NOTIFICATIONS */}
          {tab === 'notifications' && (
            <div className="rounded-xl border border-[#E6DDD0] bg-white p-6">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-[#161412]">Notification Center</h2>
                <button
                  type="button"
                  onClick={() => handleMarkNotificationsRead()}
                  className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Mark All Read
                </button>
              </div>
              <div className="mt-4 divide-y divide-slate-100">
                {(data?.notifications || []).map((n) => (
                  <div key={n.id} className="flex items-start justify-between gap-4 py-3.5">
                    <div>
                      <div className="flex items-center gap-2">
                        {!n.is_read && <span className="h-2 w-2 rounded-full bg-[#B48453]" />}
                        <span className="text-sm font-semibold text-[#161412]">{n.title}</span>
                      </div>
                      <p className="mt-1 text-xs text-slate-600">{n.body}</p>
                      <span className="mt-1 block font-mono text-[11px] text-slate-400">
                        {n.created_at.slice(0, 16).replace('T', ' ')}
                      </span>
                    </div>
                    {!n.is_read && (
                      <button
                        type="button"
                        onClick={() => handleMarkNotificationsRead(n.id)}
                        className="shrink-0 text-xs font-medium text-[#9A6F42] hover:underline"
                      >
                        Mark read
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ACCOUNT SETTINGS */}
          {tab === 'settings' && (
            <div className="max-w-xl rounded-xl border border-[#E6DDD0] bg-white p-6 space-y-4">
              <h2 className="text-base font-bold text-[#161412]">Account & Security Settings</h2>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between border-b border-slate-100 pb-2">
                  <span className="text-slate-500">Account Holder</span>
                  <span className="font-medium text-[#161412]">{data?.user.full_name}</span>
                </div>
                <div className="flex justify-between border-b border-slate-100 pb-2">
                  <span className="text-slate-500">Login Email</span>
                  <span className="font-medium text-[#161412]">{data?.user.email}</span>
                </div>
                <div className="flex justify-between border-b border-slate-100 pb-2">
                  <span className="text-slate-500">Email Verification</span>
                  <StatusTag value={data?.user.email_verified ? 'verified' : 'pending'} />
                </div>
              </div>
              <div className="flex flex-wrap gap-3 pt-2">
                <Link
                  href="/forgot-password"
                  className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                >
                  Reset Password
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    router.push('/login');
                  }}
                  className="rounded-lg bg-[#161412] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2A2520]"
                >
                  Sign Out
                </button>
              </div>
            </div>
          )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}

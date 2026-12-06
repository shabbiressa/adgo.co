'use client';

import React, {useCallback, useEffect, useMemo, useState} from 'react';
import Link from 'next/link';
import {useRouter, useSearchParams} from 'next/navigation';
import {motion} from 'motion/react';
import {
  Activity,
  BarChart3,
  Bell,
  BookOpen,
  Briefcase,
  CheckCircle2,
  CheckSquare,
  Copy,
  CreditCard,
  Database,
  Download,
  Eye,
  EyeOff,
  FileSignature,
  FileText,
  FolderOpen,
  Globe,
  Headset,
  HelpCircle,
  Image as ImageIcon,
  KeyRound,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Package,
  Plus,
  Send,
  Settings,
  Shield,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {useAuth} from '@/components/auth/AuthProvider';
import {AdminLiveChatDesk} from '@/components/admin/AdminLiveChatDesk';
import {downloadContractPdf, downloadInvoicePdf} from '@/lib/pdf';

type AdminTab =
  | 'overview'
  | 'clients'
  | 'leads'
  | 'packages'
  | 'subscriptions'
  | 'projects'
  | 'tasks'
  | 'reports'
  | 'payments'
  | 'invoices'
  | 'contracts'
  | 'team'
  | 'credentials'
  | 'approvals'
  | 'live-chat'
  | 'support'
  | 'messages'
  | 'notifications'
  | 'cms'
  | 'services'
  | 'blog'
  | 'portfolio'
  | 'seo'
  | 'integrations';

const STAFF_ROLES = [
  'super_admin',
  'admin',
  'project_manager',
  'seo_manager',
  'social_media_manager',
  'graphic_designer',
  'web_developer',
  'accountant',
  'support_agent',
];

const NAV_GROUPS: Array<{
  heading: string;
  items: Array<{id: AdminTab; label: string; icon: React.ComponentType<{className?: string}>}>;
}> = [
  {
    heading: 'Executive & CRM',
    items: [
      {id: 'overview', label: 'Overview & KPIs', icon: LayoutDashboard},
      {id: 'clients', label: 'Clients', icon: Briefcase},
      {id: 'leads', label: 'Leads CRM', icon: UserPlus},
      {id: 'packages', label: 'Packages', icon: Package},
      {id: 'subscriptions', label: 'Subscriptions', icon: Activity},
    ],
  },
  {
    heading: 'Delivery & Operations',
    items: [
      {id: 'projects', label: 'Projects & Tracks', icon: Layers},
      {id: 'tasks', label: 'Tasks', icon: CheckSquare},
      {id: 'reports', label: 'Daily / Monthly Reports', icon: BarChart3},
      {id: 'approvals', label: 'Client Approvals', icon: CheckCircle2},
      {id: 'credentials', label: 'Credentials Vault', icon: KeyRound},
    ],
  },
  {
    heading: 'Finance & Legal',
    items: [
      {id: 'payments', label: 'Verify Payments', icon: CreditCard},
      {id: 'invoices', label: 'Invoices & Billing', icon: FileText},
      {id: 'contracts', label: 'Contracts', icon: FileSignature},
    ],
  },
  {
    heading: 'Support & Team',
    items: [
      {id: 'live-chat', label: 'Live Chat Desk', icon: Headset},
      {id: 'team', label: 'Team & 9-Role RBAC', icon: Users},
      {id: 'support', label: 'Support Tickets', icon: HelpCircle},
      {id: 'messages', label: 'Client Messages', icon: MessageSquare},
      {id: 'notifications', label: 'Broadcast Alerts', icon: Bell},
    ],
  },
  {
    heading: 'Website CMS & System',
    items: [
      {id: 'cms', label: 'Website CMS & Payments', icon: Settings},
      {id: 'services', label: 'Services CMS', icon: FolderOpen},
      {id: 'blog', label: 'Blog & FAQs', icon: BookOpen},
      {id: 'portfolio', label: 'Portfolio & Reviews', icon: ImageIcon},
      {id: 'seo', label: 'SEO, Redirects & Media', icon: Globe},
      {id: 'integrations', label: 'MySQL, Integrations & Logs', icon: Database},
    ],
  },
];

interface AdminPayload {
  databaseEngine: 'mysql' | 'sqlite';
  user: {id: string; email: string; full_name: string; role: string};
  clients: Array<Record<string, string | number>>;
  packages: Array<Record<string, unknown>>;
  subscriptions: Array<Record<string, unknown>>;
  contracts: Array<Record<string, unknown>>;
  invoices: Array<Record<string, unknown>>;
  payments: Array<Record<string, unknown>>;
  projects: Array<Record<string, unknown>>;
  projectServices: Array<Record<string, unknown>>;
  tasks: Array<Record<string, unknown>>;
  reports: Array<Record<string, unknown>>;
  leads: Array<Record<string, unknown>>;
  team: Array<Record<string, unknown>>;
  tickets: Array<Record<string, unknown>>;
  conversations: Array<Record<string, unknown>>;
  services: Array<Record<string, unknown>>;
  blogs: Array<Record<string, unknown>>;
  portfolio: Array<Record<string, unknown>>;
  teamPage: Array<Record<string, unknown>>;
  faqs: Array<Record<string, unknown>>;
  testimonials: Array<Record<string, unknown>>;
  seo: Array<Record<string, unknown>>;
  redirects: Array<Record<string, unknown>>;
  media: Array<Record<string, unknown>>;
  auditLogs: Array<Record<string, unknown>>;
  liveChatSessions?: Array<Record<string, unknown>>;
  siteConfig: Record<string, unknown>;
}

function statusClass(val: string) {
  const s = (val || '').toLowerCase();
  if (['active', 'paid', 'verified', 'completed', 'approved', 'resolved', 'converted', 'published'].includes(s)) {
    return 'bg-emerald-50 text-emerald-800 border-emerald-200';
  }
  if (['pending_verification', 'in_progress', 'due_soon', 'open', 'contacted', 'qualified', 'proposal_sent'].includes(s)) {
    return 'bg-amber-50 text-amber-800 border-amber-200';
  }
  if (['overdue', 'rejected', 'suspended', 'archived', 'lost', 'revision_requested', 'urgent'].includes(s)) {
    return 'bg-rose-50 text-rose-800 border-rose-200';
  }
  return 'bg-[#F5EFE6] text-[#4A453F] border-[#E6DDD0]';
}

function StatusTag({value}: {value: string}) {
  return (
    <span
      className={`inline-block rounded border px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${statusClass(
        value
      )}`}
    >
      {(value || 'unknown').replace(/_/g, ' ')}
    </span>
  );
}

export function AdminPortal() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const {token, user, authFetch, logout} = useAuth();

  const [tab, setTab] = useState<AdminTab>(() => {
    const q = searchParams.get('tab');
    if (q && NAV_GROUPS.some((g) => g.items.some((i) => i.id === q))) {
      return q as AdminTab;
    }
    return 'overview';
  });
  const [mobileOpen, setMobileOpen] = useState(false);
  const [data, setData] = useState<AdminPayload | null>(null);
  const [loading, setLoading] = useState(() => Boolean(token));
  const [banner, setBanner] = useState<{type: 'ok' | 'err'; text: string} | null>(null);

  // Client creation form
  const [newCliName, setNewCliName] = useState('');
  const [newCliEmail, setNewCliEmail] = useState('');
  const [newCliPass, setNewCliPass] = useState('');
  const [newCliBiz, setNewCliBiz] = useState('');
  const [newCliWa, setNewCliWa] = useState('');
  const [newCliPkg, setNewCliPkg] = useState('');

  // Custom invoice form
  const [invClientId, setInvClientId] = useState('');
  const [invLabel, setInvLabel] = useState('Custom Agency Retainer');
  const [invAmount, setInvAmount] = useState('25000');
  const [invDue, setInvDue] = useState(new Date().toISOString().slice(0, 10));

  // Direct payment form
  const [dirInvId, setDirInvId] = useState('');
  const [dirAmount, setDirAmount] = useState('');
  const [dirMethod, setDirMethod] = useState('bank_transfer');
  const [dirRef, setDirRef] = useState('');

  // New package builder
  const [pkgName, setPkgName] = useState('');
  const [pkgPrice, setPkgPrice] = useState('50000');
  const [pkgDeposit, setPkgDeposit] = useState('50');
  const [pkgSecondDays, setPkgSecondDays] = useState('14');
  const [pkgDuration, setPkgDuration] = useState('3');
  const [pkgDeliverables, setPkgDeliverables] = useState(
    'SEO Technical Audit\n12 Social Media Creatives\nMeta & Google Ads Management'
  );

  // Task creation
  const [taskClientId, setTaskClientId] = useState('');
  const [taskCategory, setTaskCategory] = useState('SEO');
  const [taskTitle, setTaskTitle] = useState('');
  const [taskPriority, setTaskPriority] = useState('medium');
  const [taskDue, setTaskDue] = useState(new Date().toISOString().slice(0, 10));

  // Document upload
  const [docClientId, setDocClientId] = useState('');
  const [docTitle, setDocTitle] = useState('');
  const [docUrl, setDocUrl] = useState('');

  // Report publisher
  const [repClientId, setRepClientId] = useState('');
  const [repType, setRepType] = useState<'daily' | 'weekly' | 'monthly'>('daily');
  const [repDate, setRepDate] = useState(new Date().toISOString().slice(0, 10));
  const [repCat, setRepCat] = useState('SEO & Growth');
  const [repTitle, setRepTitle] = useState('');
  const [repSummary, setRepSummary] = useState('');
  const [repWork, setRepWork] = useState('');
  const [repClientNotes, setRepClientNotes] = useState('');
  const [repInternalNotes, setRepInternalNotes] = useState('');

  // Team creation
  const [staffName, setStaffName] = useState('');
  const [staffEmail, setStaffEmail] = useState('');
  const [staffPass, setStaffPass] = useState('');
  const [staffRole, setStaffRole] = useState('project_manager');

  // Vault state
  const [vaultCreds, setVaultCreds] = useState<Array<Record<string, string>>>([]);
  const [vaultRevealed, setVaultRevealed] = useState<Record<string, string>>({});
  const [vClientId, setVClientId] = useState('');
  const [vLabel, setVLabel] = useState('');
  const [vCat, setVCat] = useState('Domain & Hosting');
  const [vUser, setVUser] = useState('');
  const [vSecret, setVSecret] = useState('');
  const [vUrl, setVUrl] = useState('');

  // Approvals sender
  const [aprClientId, setAprClientId] = useState('');
  const [aprCat, setAprCat] = useState('social_post');
  const [aprTitle, setAprTitle] = useState('');
  const [aprDesc, setAprDesc] = useState('');
  const [aprAsset, setAprAsset] = useState('');
  const [allApprovals, setAllApprovals] = useState<Array<Record<string, string>>>([]);

  // Messages
  const [msgClientId, setMsgClientId] = useState('');
  const [msgThread, setMsgThread] = useState<Array<Record<string, string>>>([]);
  const [msgReply, setMsgReply] = useState('');

  // Broadcast notifications
  const [ntfTarget, setNtfTarget] = useState<'all_clients' | 'selected_clients' | 'team'>('all_clients');
  const [ntfType, setNtfType] = useState('announcement');
  const [ntfTitle, setNtfTitle] = useState('');
  const [ntfBody, setNtfBody] = useState('');

  // CMS Config editor
  const [cmsDraft, setCmsDraft] = useState<Record<string, unknown>>({});

  // Blog creator
  const [blogTitle, setBlogTitle] = useState('');
  const [blogCat, setBlogCat] = useState('Digital Strategy');
  const [blogExcerpt, setBlogExcerpt] = useState('');
  const [blogContent, setBlogContent] = useState('');

  // FAQ creator
  const [faqQ, setFaqQ] = useState('');
  const [faqA, setFaqA] = useState('');

  // Portfolio creator
  const [prtTitle, setPrtTitle] = useState('');
  const [prtCat, setPrtCat] = useState('Web Development');
  const [prtIndustry, setPrtIndustry] = useState('Real Estate');
  const [prtSummary, setPrtSummary] = useState('');

  // Redirect creator
  const [rdrSrc, setRdrSrc] = useState('');
  const [rdrDest, setRdrDest] = useState('');

  // Media creator
  const [medTitle, setMedTitle] = useState('');
  const [medUrl, setMedUrl] = useState('');

  const loadAll = useCallback(async () => {
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const [ovRes, crRes, apRes] = await Promise.all([
        authFetch('/api/admin/overview'),
        authFetch('/api/credentials'),
        authFetch('/api/approvals'),
      ]);
      if (ovRes.ok) {
        const payload: AdminPayload = await ovRes.json();
        setData(payload);
        setCmsDraft(payload.siteConfig || {});
        const firstCli = String(payload.clients?.[0]?.id || '');
        if (firstCli) {
          setInvClientId((p) => p || firstCli);
          setTaskClientId((p) => p || firstCli);
          setDocClientId((p) => p || firstCli);
          setRepClientId((p) => p || firstCli);
          setVClientId((p) => p || firstCli);
          setAprClientId((p) => p || firstCli);
          setMsgClientId((p) => p || firstCli);
        }
        const firstInv = payload.invoices?.find((i) => i.status !== 'paid');
        if (firstInv) {
          setDirInvId((p) => p || String(firstInv.id));
          setDirAmount((p) =>
            p || String(Math.max(0, Number(firstInv.total_amount) - Number(firstInv.paid_amount)))
          );
        }
      }
      if (crRes.ok) {
        const cr = await crRes.json();
        setVaultCreds(cr.credentials || []);
      }
      if (apRes.ok) {
        const ap = await apRes.json();
        setAllApprovals(ap.approvals || []);
      }
    } finally {
      setLoading(false);
    }
  }, [token, authFetch]);

  useEffect(() => {
    async function init() {
      await loadAll();
    }
    void init();
  }, [loadAll]);

  const loadMessagesForClient = useCallback(
    async (clientId: string) => {
      if (!token || !clientId) return;
      const res = await authFetch(`/api/messages?clientId=${encodeURIComponent(clientId)}`);
      if (res.ok) {
        const out = await res.json();
        setMsgThread(out.messages || []);
      }
    },
    [token, authFetch]
  );

  useEffect(() => {
    async function fetchThread() {
      if (tab === 'messages' && msgClientId) {
        await loadMessagesForClient(msgClientId);
      }
    }
    void fetchThread();
  }, [tab, msgClientId, loadMessagesForClient]);

  function flash(type: 'ok' | 'err', text: string) {
    setBanner({type, text});
  }

  // Real metrics computed strictly from DB records
  const kpis = useMemo(() => {
    if (!data) {
      return {
        revenueCollected: 0,
        outstanding: 0,
        pendingVerifyCount: 0,
        activeClients: 0,
        openTickets: 0,
        newLeads: 0,
        waitingLiveChats: 0,
        serviceBars: [] as Array<{name: string; avg: number}>,
      };
    }
    const revenueCollected = data.invoices.reduce((a, i) => a + Number(i.paid_amount || 0), 0);
    const totalBilled = data.invoices.reduce((a, i) => a + Number(i.total_amount || 0), 0);
    const outstanding = Math.max(0, totalBilled - revenueCollected);
    const pendingVerifyCount = data.payments.filter((p) => p.status === 'pending_verification').length;
    const activeClients = data.clients.filter((c) => c.status === 'active').length;
    const openTickets = data.tickets.filter((t) => ['open', 'in_progress'].includes(String(t.status))).length;
    const newLeads = data.leads.filter((l) => l.status === 'new').length;
    const waitingLiveChats = (data.liveChatSessions || []).filter(
      (s) => s.status === 'waiting_agent' || Number(s.unread_by_admin || 0) > 0
    ).length;

    const svcMap = new Map<string, {sum: number; count: number}>();
    for (const ps of data.projectServices) {
      const name = String(ps.service_name || 'Service');
      const cur = svcMap.get(name) || {sum: 0, count: 0};
      cur.sum += Number(ps.progress_percent || 0);
      cur.count += 1;
      svcMap.set(name, cur);
    }
    const serviceBars = Array.from(svcMap.entries())
      .map(([name, v]) => ({name, avg: Math.round(v.sum / v.count)}))
      .slice(0, 8);

    return {
      revenueCollected,
      outstanding,
      pendingVerifyCount,
      activeClients,
      openTickets,
      newLeads,
      waitingLiveChats,
      serviceBars,
    };
  }, [data]);

  async function apiCall(url: string, method: string, body?: unknown, successMsg?: string) {
    const res = await authFetch(url, {
      method,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const out = await res.json();
    if (!res.ok) {
      flash('err', out.error || 'Action failed.');
      return false;
    }
    if (successMsg) flash('ok', successMsg);
    await loadAll();
    return true;
  }

  if (!token || user?.role === 'client') {
    return (
      <div className="min-h-screen bg-[#FAF7F2] px-6 py-20 text-[#161412]">
        <div className="mx-auto max-w-md rounded-2xl border border-[#E6DDD0] bg-white p-8 text-center">
          <Shield className="mx-auto h-10 w-10 text-[#9A6F42]" />
          <h1 className="mt-4 text-xl font-bold text-[#161412]">Admin & Team Access Required</h1>
          <p className="mt-2 text-sm text-[#4A453F]">
            Sign in with an ADGO Digital staff or Super Admin account to access operations, billing verification, and CMS tools.
          </p>
          <div className="mt-6 flex flex-col gap-3">
            <Link
              href="/login"
              className="rounded-lg bg-[#161412] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#2A2520]"
            >
              Sign In to Admin Console
            </Link>
            <Link
              href="/"
              className="rounded-lg border border-[#D8CEC0] px-5 py-2.5 text-sm text-[#4A453F] hover:bg-[#FAF7F2]"
            >
              Return to Public Site
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (loading || !data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF7F2] text-sm text-[#4A453F]">
        Loading ADGO Super Admin Console...
      </div>
    );
  }

  const pmConfig = (cmsDraft.paymentMethods || {}) as {
    bankTransfer?: {bankName?: string; accountTitle?: string; accountNumber?: string};
    jazzCash?: {accountTitle?: string; number?: string};
    easypaisa?: {accountTitle?: string; number?: string};
  };
  const integrationsConfig = (cmsDraft.integrations || {}) as Record<string, unknown>;

  return (
    <div className="flex min-h-screen bg-[#FAF7F2] text-[#161412]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-68 shrink-0 flex-col border-r border-[#2D2720] bg-[#161412] text-[#E6DDD0] lg:flex">
        <div className="flex h-16 items-center justify-between border-b border-[#2D2720] px-5">
          <Link href="/" className="font-bold tracking-tight text-white">
            ADGO <span className="text-[#D4AC7D]">Admin</span>
          </Link>
          <span className="font-mono text-[10px] uppercase text-emerald-400">
            {data.databaseEngine}
          </span>
        </div>
        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          {NAV_GROUPS.map((grp) => (
            <div key={grp.heading}>
              <div className="px-3 text-[10px] font-bold uppercase tracking-wider text-[#8C8277]">
                {grp.heading}
              </div>
              <div className="mt-1.5 space-y-0.5">
                {grp.items.map((item) => {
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
                          layoutId="admin-nav-active"
                          transition={{type: 'spring', stiffness: 420, damping: 34}}
                          className="absolute inset-0 rounded-lg bg-[#B48453]"
                        />
                      )}
                      <span className="relative z-10 flex items-center gap-2.5">
                        <Icon className="h-4 w-4 shrink-0" />
                        <span>{item.label}</span>
                      </span>
                      {item.id === 'payments' && kpis.pendingVerifyCount > 0 && (
                        <span className="relative z-10 font-mono text-[11px] text-amber-300 tabular-nums">
                          {kpis.pendingVerifyCount}
                        </span>
                      )}
                      {item.id === 'leads' && kpis.newLeads > 0 && (
                        <span className="relative z-10 font-mono text-[11px] text-[#D4AC7D] tabular-nums">
                          {kpis.newLeads}
                        </span>
                      )}
                      {item.id === 'live-chat' && kpis.waitingLiveChats > 0 && (
                        <span className="relative z-10 font-mono text-[11px] font-bold text-emerald-300 tabular-nums">
                          {kpis.waitingLiveChats}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
        <div className="border-t border-[#2D2720] p-3">
          <div className="mb-2 px-2 text-[11px] text-[#A89E92]">
            {data.user.full_name} · {data.user.role.replace(/_/g, ' ')}
          </div>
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
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-[#161412]/70" onClick={() => setMobileOpen(false)} />
          <aside className="relative z-10 flex w-72 flex-col bg-[#161412] text-[#E6DDD0]">
            <div className="flex h-16 items-center justify-between border-b border-[#2D2720] px-5">
              <span className="font-bold text-white">ADGO <span className="text-[#D4AC7D]">Admin</span></span>
              <button type="button" onClick={() => setMobileOpen(false)}>
                <X className="h-5 w-5 text-[#A89E92]" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-4">
              {NAV_GROUPS.map((grp) => (
                <div key={grp.heading}>
                  <div className="px-2 text-[10px] font-bold uppercase text-[#8C8277]">
                    {grp.heading}
                  </div>
                  {grp.items.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setTab(item.id);
                        setMobileOpen(false);
                      }}
                      className={`mt-1 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs ${
                        tab === item.id ? 'bg-[#B48453] text-white' : 'text-[#D8CEC0]'
                      }`}
                    >
                      <item.icon className="h-4 w-4" />
                      {item.label}
                    </button>
                  ))}
                </div>
              ))}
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
              onClick={() => setMobileOpen(true)}
              className="rounded-lg border border-[#E6DDD0] p-2 lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div>
              <h1 className="text-base font-bold text-[#161412]">
                {NAV_GROUPS.flatMap((g) => g.items).find((i) => i.id === tab)?.label}
              </h1>
              <p className="text-xs text-[#5C554D]">
                ADGO Digital Operations · Engine: {data.databaseEngine.toUpperCase()}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {kpis.waitingLiveChats > 0 && tab !== 'live-chat' && (
              <button
                type="button"
                onClick={() => setTab('live-chat')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                <Headset className="h-3.5 w-3.5" />
                <span>{kpis.waitingLiveChats} Live Chat Waiting</span>
              </button>
            )}
            <Link
              href="/"
              className="rounded-lg border border-[#D8CEC0] px-3 py-1.5 text-xs font-medium text-[#161412] hover:bg-[#FAF7F2]"
            >
              View Live Website
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6">
          {banner && (
            <div
              className={`mb-5 flex items-center justify-between rounded-xl border px-4 py-3 text-sm ${
                banner.type === 'ok'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                  : 'border-rose-200 bg-rose-50 text-rose-900'
              }`}
            >
              <span>{banner.text}</span>
              <button type="button" onClick={() => setBanner(null)}>
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* 1. OVERVIEW */}
          {tab === 'overview' && (
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
                {[
                  ['Verified Revenue', `PKR ${kpis.revenueCollected.toLocaleString()}`, 'text-emerald-700'],
                  ['Outstanding Dues', `PKR ${kpis.outstanding.toLocaleString()}`, 'text-[#161412]'],
                  ['Pending Proofs', String(kpis.pendingVerifyCount), 'text-amber-700'],
                  ['Active Clients', String(kpis.activeClients), 'text-[#9A6F42]'],
                  ['New Leads / Tickets', `${kpis.newLeads} / ${kpis.openTickets}`, 'text-[#161412]'],
                ].map(([label, value, color]) => (
                  <div key={label} className="rounded-xl border border-[#E6DDD0] bg-white p-5">
                    <div className="text-xs font-medium text-[#5C554D]">{label}</div>
                    <div className={`mt-2 font-mono text-xl font-bold tabular-nums ${color}`}>
                      {value}
                    </div>
                  </div>
                ))}
              </div>

              <div className="grid gap-6 lg:grid-cols-2">
                <div className="rounded-xl border border-[#E6DDD0] bg-white p-6">
                  <h2 className="text-sm font-bold text-[#161412]">
                    Billing Collection Breakdown (Live Database)
                  </h2>
                  <div className="mt-5 space-y-4">
                    {(() => {
                      const total = Math.max(1, kpis.revenueCollected + kpis.outstanding);
                      const paidPct = Math.round((kpis.revenueCollected / total) * 100);
                      const duePct = 100 - paidPct;
                      return (
                        <>
                          <svg viewBox="0 0 400 32" className="h-8 w-full overflow-hidden rounded-lg">
                            <rect x="0" y="0" width={paidPct * 4} height="32" fill="#047857" />
                            <rect x={paidPct * 4} y="0" width={duePct * 4} height="32" fill="#E6DDD0" />
                          </svg>
                          <div className="flex justify-between font-mono text-xs text-[#4A453F] tabular-nums">
                            <span>Collected: {paidPct}% (PKR {kpis.revenueCollected.toLocaleString()})</span>
                            <span>Outstanding: {duePct}% (PKR {kpis.outstanding.toLocaleString()})</span>
                          </div>
                        </>
                      );
                    })()}
                  </div>
                </div>

                <div className="rounded-xl border border-[#E6DDD0] bg-white p-6">
                  <h2 className="text-sm font-bold text-[#161412]">
                    Average Progress Across Active Service Tracks
                  </h2>
                  <div className="mt-4 space-y-3">
                    {kpis.serviceBars.map((sb) => (
                      <div key={sb.name}>
                        <div className="flex justify-between text-xs">
                          <span className="font-medium text-[#161412]">{sb.name}</span>
                          <span className="font-mono text-[#5C554D] tabular-nums">{sb.avg}%</span>
                        </div>
                        <div className="mt-1 h-2 w-full rounded bg-[#F5EFE6]">
                          <div className="h-full rounded bg-[#B48453]" style={{width: `${sb.avg}%`}} />
                        </div>
                      </div>
                    ))}
                    {kpis.serviceBars.length === 0 && (
                      <p className="text-xs text-[#5C554D]">
                        Service track telemetry populates automatically as clients onboard.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 2. CLIENTS */}
          {tab === 'clients' && (
            <div className="space-y-6">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const ok = await apiCall(
                    '/api/admin/clients',
                    'POST',
                    {
                      fullName: newCliName,
                      email: newCliEmail,
                      password: newCliPass,
                      businessName: newCliBiz,
                      whatsapp: newCliWa,
                      packageId: newCliPkg || undefined,
                    },
                    'Client account provisioned.'
                  );
                  if (ok) {
                    setNewCliName('');
                    setNewCliEmail('');
                    setNewCliPass('');
                    setNewCliBiz('');
                    setNewCliWa('');
                  }
                }}
                className="rounded-xl border border-[#E6DDD0] bg-white p-5"
              >
                <h2 className="text-sm font-bold text-[#161412]">Create & Auto-Onboard Client</h2>
                <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  <input
                    required
                    placeholder="Client Full Name"
                    value={newCliName}
                    onChange={(e) => setNewCliName(e.target.value)}
                    className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                  <input
                    required
                    type="email"
                    placeholder="Client Email"
                    value={newCliEmail}
                    onChange={(e) => setNewCliEmail(e.target.value)}
                    className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                  <input
                    required
                    type="password"
                    minLength={8}
                    placeholder="Initial Password (8+ chars)"
                    value={newCliPass}
                    onChange={(e) => setNewCliPass(e.target.value)}
                    className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                  <input
                    required
                    placeholder="Business Name"
                    value={newCliBiz}
                    onChange={(e) => setNewCliBiz(e.target.value)}
                    className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                  <input
                    required
                    placeholder="WhatsApp (+92...)"
                    value={newCliWa}
                    onChange={(e) => setNewCliWa(e.target.value)}
                    className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                  <select
                    value={newCliPkg}
                    onChange={(e) => setNewCliPkg(e.target.value)}
                    className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  >
                    <option value="">No Package Yet</option>
                    {data.packages.map((p) => (
                      <option key={String(p.id)} value={String(p.id)}>
                        Onboard: {String(p.name)}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="submit"
                  className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#B48453] px-4 py-2 text-xs font-semibold text-white hover:bg-[#9A6F42]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Provision Client Account
                </button>
              </form>

              <div className="overflow-x-auto rounded-xl border border-[#E6DDD0] bg-white">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#E6DDD0] bg-slate-50 font-semibold text-slate-600">
                    <tr>
                      <th className="px-4 py-3">Business & Contact</th>
                      <th className="px-4 py-3">Location</th>
                      <th className="px-4 py-3">Assigned Manager</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Controls</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.clients.map((c) => (
                      <tr key={String(c.id)}>
                        <td className="px-4 py-3">
                          <div className="font-bold text-[#161412]">{String(c.business_name)}</div>
                          <div className="text-slate-600">
                            {String(c.full_name)} · {String(c.email)}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-slate-600">
                          {String(c.city)}, {String(c.country)}
                        </td>
                        <td className="px-4 py-3">
                          <select
                            value={String(c.assigned_pm_id || '')}
                            onChange={(e) =>
                              apiCall(
                                '/api/admin/clients',
                                'PATCH',
                                {
                                  action: 'update_client',
                                  clientId: c.id,
                                  assignedPmId: e.target.value,
                                },
                                'Project manager assigned.'
                              )
                            }
                            className="rounded border border-slate-300 px-2 py-1 text-xs"
                          >
                            <option value="">Unassigned</option>
                            {data.team.map((tm) => (
                              <option key={String(tm.id)} value={String(tm.id)}>
                                {String(tm.full_name)}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-4 py-3">
                          <StatusTag value={String(c.status)} />
                        </td>
                        <td className="px-4 py-3">
                          <select
                            value={String(c.status)}
                            onChange={(e) =>
                              apiCall(
                                '/api/admin/clients',
                                'PATCH',
                                {
                                  action: 'update_client',
                                  clientId: c.id,
                                  status: e.target.value,
                                },
                                'Client status updated.'
                              )
                            }
                            className="rounded border border-slate-300 px-2 py-1 text-xs"
                          >
                            <option value="active">Active</option>
                            <option value="suspended">Suspended</option>
                            <option value="archived">Archived</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 3. LEADS CRM */}
          {tab === 'leads' && (
            <div className="overflow-x-auto rounded-xl border border-[#E6DDD0] bg-white">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E6DDD0] bg-slate-50 font-semibold text-slate-600">
                  <tr>
                    <th className="px-4 py-3">Lead</th>
                    <th className="px-4 py-3">Service & Budget</th>
                    <th className="px-4 py-3">Message</th>
                    <th className="px-4 py-3">Follow-Up</th>
                    <th className="px-4 py-3">Stage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.leads.map((l) => (
                    <tr key={String(l.id)}>
                      <td className="px-4 py-3">
                        <div className="font-bold text-[#161412]">{String(l.name)}</div>
                        <div className="text-slate-600">
                          {String(l.email)} · {String(l.whatsapp || l.phone || '')}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-900">{String(l.service_interest)}</div>
                        <div className="text-slate-500">{String(l.budget)}</div>
                      </td>
                      <td className="max-w-xs px-4 py-3 text-slate-600">{String(l.message || '')}</td>
                      <td className="px-4 py-3 font-mono">
                        <input
                          type="date"
                          defaultValue={String(l.follow_up_date || '')}
                          onBlur={(e) =>
                            apiCall('/api/leads', 'PATCH', {
                              id: l.id,
                              followUpDate: e.target.value,
                            })
                          }
                          className="rounded border border-slate-300 px-2 py-1 text-xs"
                        />
                      </td>
                      <td className="px-4 py-3">
                        <select
                          value={String(l.status)}
                          onChange={(e) =>
                            apiCall(
                              '/api/leads',
                              'PATCH',
                              {id: l.id, status: e.target.value},
                              'Lead stage updated.'
                            )
                          }
                          className="rounded border border-slate-300 px-2 py-1 text-xs"
                        >
                          <option value="new">New</option>
                          <option value="contacted">Contacted</option>
                          <option value="qualified">Qualified</option>
                          <option value="proposal_sent">Proposal Sent</option>
                          <option value="converted">Converted</option>
                          <option value="lost">Lost</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* 4. PACKAGES */}
          {tab === 'packages' && (
            <div className="space-y-6">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const ok = await apiCall(
                    '/api/admin/packages',
                    'POST',
                    {
                      name: pkgName,
                      monthly_price: Number(pkgPrice),
                      deposit_percent: Number(pkgDeposit),
                      second_payment_days: Number(pkgSecondDays),
                      duration_months: Number(pkgDuration),
                      deliverables: pkgDeliverables
                        .split('\n')
                        .map((s) => s.trim())
                        .filter(Boolean),
                    },
                    'New growth package published.'
                  );
                  if (ok) setPkgName('');
                }}
                className="rounded-xl border border-[#E6DDD0] bg-white p-5 space-y-3"
              >
                <h2 className="text-sm font-bold text-[#161412]">Create Package Plan</h2>
                <div className="grid gap-3 sm:grid-cols-5">
                  <input
                    required
                    placeholder="Package Name"
                    value={pkgName}
                    onChange={(e) => setPkgName(e.target.value)}
                    className="rounded-lg border border-slate-300 px-3 py-2 text-xs sm:col-span-2"
                  />
                  <input
                    required
                    type="number"
                    placeholder="Monthly PKR"
                    value={pkgPrice}
                    onChange={(e) => setPkgPrice(e.target.value)}
                    className="rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs"
                  />
                  <input
                    required
                    type="number"
                    placeholder="Deposit %"
                    value={pkgDeposit}
                    onChange={(e) => setPkgDeposit(e.target.value)}
                    className="rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs"
                  />
                  <input
                    required
                    type="number"
                    placeholder="Balance Days"
                    value={pkgSecondDays}
                    onChange={(e) => setPkgSecondDays(e.target.value)}
                    className="rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs"
                  />
                </div>
                <textarea
                  rows={2}
                  value={pkgDeliverables}
                  onChange={(e) => setPkgDeliverables(e.target.value)}
                  placeholder="One deliverable per line"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-[#B48453] px-4 py-2 text-xs font-semibold text-white hover:bg-[#9A6F42]"
                >
                  Save Package
                </button>
              </form>

              <div className="grid gap-4 md:grid-cols-2">
                {data.packages.map((p) => (
                  <div key={String(p.id)} className="rounded-xl border border-[#E6DDD0] bg-white p-5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-base font-bold text-[#161412]">{String(p.name)}</h3>
                        <p className="font-mono text-xs text-slate-600 tabular-nums">
                          {String(p.currency)} {Number(p.monthly_price).toLocaleString()} · Deposit{' '}
                          {Number(p.deposit_percent)}% · Balance in {Number(p.second_payment_days)}d
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          apiCall(`/api/admin/packages?id=${String(p.id)}`, 'DELETE', undefined, 'Package deleted.')
                        }
                        className="rounded border border-rose-200 p-1.5 text-rose-700 hover:bg-rose-50"
                        title="Delete package"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 5. SUBSCRIPTIONS */}
          {tab === 'subscriptions' && (
            <div className="overflow-x-auto rounded-xl border border-[#E6DDD0] bg-white">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E6DDD0] bg-slate-50 font-semibold text-slate-600">
                  <tr>
                    <th className="px-4 py-3">Subscription ID</th>
                    <th className="px-4 py-3">Package</th>
                    <th className="px-4 py-3">Price</th>
                    <th className="px-4 py-3">Start / Renewal</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.subscriptions.map((s) => (
                    <tr key={String(s.id)}>
                      <td className="px-4 py-3 font-mono">{String(s.id)}</td>
                      <td className="px-4 py-3 font-semibold text-[#161412]">{String(s.package_name)}</td>
                      <td className="px-4 py-3 font-mono tabular-nums">
                        {String(s.currency)} {Number(s.monthly_price).toLocaleString()}
                      </td>
                      <td className="px-4 py-3 font-mono tabular-nums">
                        {String(s.start_date)} → {String(s.next_renewal_date)}
                      </td>
                      <td className="px-4 py-3">
                        <StatusTag value={String(s.status)} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* 6. PROJECTS & 9 TRACKS */}
          {tab === 'projects' && (
            <div className="space-y-6">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const ok = await apiCall(
                    '/api/admin/projects',
                    'POST',
                    {
                      action: 'upload_document',
                      clientId: docClientId,
                      title: docTitle,
                      fileUrl: docUrl,
                      fileName: docTitle.toLowerCase().replace(/\s+/g, '-') + '.pdf',
                    },
                    'Document added to Client Documents library.'
                  );
                  if (ok) {
                    setDocTitle('');
                    setDocUrl('');
                  }
                }}
                className="flex flex-wrap items-end gap-3 rounded-xl border border-[#E6DDD0] bg-white p-5"
              >
                <div className="min-w-[180px] flex-1">
                  <label className="mb-1 block text-xs font-medium text-slate-700">Client</label>
                  <select
                    value={docClientId}
                    onChange={(e) => setDocClientId(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  >
                    {data.clients.map((c) => (
                      <option key={String(c.id)} value={String(c.id)}>
                        {String(c.business_name)}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="min-w-[200px] flex-1">
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Share Project Document Title
                  </label>
                  <input
                    required
                    value={docTitle}
                    onChange={(e) => setDocTitle(e.target.value)}
                    placeholder="SEO Audit Q2 / Brand Guidelines"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>
                <div className="min-w-[220px] flex-1">
                  <label className="mb-1 block text-xs font-medium text-slate-700">Document URL</label>
                  <input
                    required
                    value={docUrl}
                    onChange={(e) => setDocUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>
                <button
                  type="submit"
                  className="rounded-lg bg-[#161412] px-4 py-2 text-xs font-semibold text-white"
                >
                  Publish Document
                </button>
              </form>

              {data.projects.map((pr) => (
                <div key={String(pr.id)} className="rounded-xl border border-[#E6DDD0] bg-white p-6">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <div className="text-xs font-medium text-[#9A6F42]">{String(pr.business_name)}</div>
                      <h3 className="text-base font-bold text-[#161412]">{String(pr.name)}</h3>
                    </div>
                    <div className="flex items-center gap-3">
                      <select
                        value={String(pr.status)}
                        onChange={(e) =>
                          apiCall(
                            '/api/admin/projects',
                            'PATCH',
                            {action: 'update_project', projectId: pr.id, status: e.target.value},
                            'Project status updated.'
                          )
                        }
                        className="rounded border border-slate-300 px-2.5 py-1.5 text-xs"
                      >
                        <option value="onboarding">Onboarding</option>
                        <option value="in_progress">In Progress</option>
                        <option value="review">Review</option>
                        <option value="live">Live</option>
                        <option value="completed">Completed</option>
                      </select>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        defaultValue={Number(pr.progress_percent)}
                        onBlur={(e) =>
                          apiCall(
                            '/api/admin/projects',
                            'PATCH',
                            {
                              action: 'update_project',
                              projectId: pr.id,
                              progressPercent: Number(e.target.value),
                            },
                            'Project progress updated.'
                          )
                        }
                        className="w-20 rounded border border-slate-300 px-2.5 py-1.5 font-mono text-xs"
                      />
                    </div>
                  </div>
                  <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {data.projectServices
                      .filter((ps) => ps.project_id === pr.id)
                      .map((ps) => (
                        <div key={String(ps.id)} className="rounded-lg border border-[#E6DDD0] bg-slate-50 p-3">
                          <div className="text-xs font-semibold text-slate-900">
                            {String(ps.service_name)}
                          </div>
                          <div className="mt-2 flex items-center gap-2">
                            <select
                              value={String(ps.status)}
                              onChange={(e) =>
                                apiCall(
                                  '/api/admin/projects',
                                  'PATCH',
                                  {
                                    action: 'update_service_progress',
                                    serviceId: ps.id,
                                    status: e.target.value,
                                  },
                                  'Track status updated.'
                                )
                              }
                              className="flex-1 rounded border border-slate-300 bg-white px-2 py-1 text-[11px]"
                            >
                              <option value="not_started">Not Started</option>
                              <option value="in_progress">In Progress</option>
                              <option value="review">Review</option>
                              <option value="live">Live</option>
                              <option value="completed">Completed</option>
                            </select>
                            <input
                              type="number"
                              min={0}
                              max={100}
                              defaultValue={Number(ps.progress_percent)}
                              onBlur={(e) =>
                                apiCall('/api/admin/projects', 'PATCH', {
                                  action: 'update_service_progress',
                                  serviceId: ps.id,
                                  progressPercent: Number(e.target.value),
                                })
                              }
                              className="w-16 rounded border border-slate-300 bg-white px-2 py-1 font-mono text-[11px]"
                            />
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* 7. TASKS */}
          {tab === 'tasks' && (
            <div className="space-y-6">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const pr = data.projects.find((p) => p.client_id === taskClientId);
                  const ok = await apiCall(
                    '/api/admin/projects',
                    'POST',
                    {
                      action: 'create_task',
                      clientId: taskClientId,
                      projectId: pr?.id || 'manual',
                      serviceCategory: taskCategory,
                      title: taskTitle,
                      priority: taskPriority,
                      dueDate: taskDue,
                    },
                    'Task created.'
                  );
                  if (ok) setTaskTitle('');
                }}
                className="flex flex-wrap items-end gap-3 rounded-xl border border-[#E6DDD0] bg-white p-5"
              >
                <select
                  value={taskClientId}
                  onChange={(e) => setTaskClientId(e.target.value)}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                >
                  {data.clients.map((c) => (
                    <option key={String(c.id)} value={String(c.id)}>
                      {String(c.business_name)}
                    </option>
                  ))}
                </select>
                <input
                  required
                  placeholder="Service Category"
                  value={taskCategory}
                  onChange={(e) => setTaskCategory(e.target.value)}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
                <input
                  required
                  placeholder="Task Title"
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  className="min-w-[200px] flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
                <select
                  value={taskPriority}
                  onChange={(e) => setTaskPriority(e.target.value)}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
                <input
                  type="date"
                  value={taskDue}
                  onChange={(e) => setTaskDue(e.target.value)}
                  className="rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-[#B48453] px-4 py-2 text-xs font-semibold text-white"
                >
                  Add Task
                </button>
              </form>

              <div className="overflow-x-auto rounded-xl border border-[#E6DDD0] bg-white">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#E6DDD0] bg-slate-50 font-semibold text-slate-600">
                    <tr>
                      <th className="px-4 py-3">Client</th>
                      <th className="px-4 py-3">Task</th>
                      <th className="px-4 py-3">Category</th>
                      <th className="px-4 py-3">Due</th>
                      <th className="px-4 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.tasks.map((t) => (
                      <tr key={String(t.id)}>
                        <td className="px-4 py-3 font-medium">{String(t.business_name || '')}</td>
                        <td className="px-4 py-3 font-semibold text-[#161412]">{String(t.title)}</td>
                        <td className="px-4 py-3">{String(t.service_category)}</td>
                        <td className="px-4 py-3 font-mono">{String(t.due_date)}</td>
                        <td className="px-4 py-3">
                          <select
                            value={String(t.status)}
                            onChange={(e) =>
                              apiCall(
                                '/api/admin/projects',
                                'PATCH',
                                {
                                  action: 'update_task',
                                  taskId: t.id,
                                  clientId: t.client_id,
                                  title: t.title,
                                  status: e.target.value,
                                },
                                'Task status updated.'
                              )
                            }
                            className="rounded border border-slate-300 px-2 py-1 text-xs"
                          >
                            <option value="todo">To Do</option>
                            <option value="in_progress">In Progress</option>
                            <option value="review">Review</option>
                            <option value="completed">Completed</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 8. REPORTS PUBLISHER */}
          {tab === 'reports' && (
            <div className="grid gap-6 lg:grid-cols-5">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const pr = data.projects.find((p) => p.client_id === repClientId);
                  const ok = await apiCall(
                    '/api/admin/reports',
                    'POST',
                    {
                      clientId: repClientId,
                      projectId: pr?.id || '',
                      reportType: repType,
                      reportDate: repDate,
                      serviceCategory: repCat,
                      title: repTitle,
                      summary: repSummary,
                      workCompleted: repWork,
                      clientNotes: repClientNotes,
                      internalNotes: repInternalNotes,
                      isPublished: true,
                    },
                    'Report published and client notified.'
                  );
                  if (ok) {
                    setRepTitle('');
                    setRepSummary('');
                    setRepWork('');
                    setRepClientNotes('');
                    setRepInternalNotes('');
                  }
                }}
                className="space-y-3 rounded-xl border border-[#E6DDD0] bg-white p-5 lg:col-span-2"
              >
                <h2 className="text-sm font-bold text-[#161412]">Publish Client Progress Report</h2>
                <select
                  value={repClientId}
                  onChange={(e) => setRepClientId(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                >
                  {data.clients.map((c) => (
                    <option key={String(c.id)} value={String(c.id)}>
                      {String(c.business_name)}
                    </option>
                  ))}
                </select>
                <div className="grid grid-cols-2 gap-3">
                  <select
                    value={repType}
                    onChange={(e) => setRepType(e.target.value as 'daily' | 'weekly' | 'monthly')}
                    className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  >
                    <option value="daily">Daily Report</option>
                    <option value="weekly">Weekly Report</option>
                    <option value="monthly">Monthly Report</option>
                  </select>
                  <input
                    type="date"
                    value={repDate}
                    onChange={(e) => setRepDate(e.target.value)}
                    className="rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs"
                  />
                </div>
                <input
                  required
                  placeholder="Service Category"
                  value={repCat}
                  onChange={(e) => setRepCat(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
                <input
                  required
                  placeholder="Report Title"
                  value={repTitle}
                  onChange={(e) => setRepTitle(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
                <textarea
                  required
                  rows={2}
                  placeholder="Executive Summary"
                  value={repSummary}
                  onChange={(e) => setRepSummary(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
                <textarea
                  required
                  rows={2}
                  placeholder="Work Completed"
                  value={repWork}
                  onChange={(e) => setRepWork(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
                <input
                  placeholder="Client-Facing Next Steps"
                  value={repClientNotes}
                  onChange={(e) => setRepClientNotes(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
                <input
                  placeholder="Internal Team Only Notes (never shown to client)"
                  value={repInternalNotes}
                  onChange={(e) => setRepInternalNotes(e.target.value)}
                  className="w-full rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs"
                />
                <button
                  type="submit"
                  className="w-full rounded-lg bg-[#B48453] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#9A6F42]"
                >
                  Publish Report
                </button>
              </form>

              <div className="space-y-3 lg:col-span-3">
                {data.reports.map((r) => (
                  <div key={String(r.id)} className="rounded-xl border border-[#E6DDD0] bg-white p-4">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-[#161412]">
                        {String(r.business_name)} · {String(r.title)}
                      </span>
                      <StatusTag value={String(r.report_type)} />
                    </div>
                    <p className="mt-1 text-xs text-slate-600">{String(r.summary)}</p>
                    {Boolean(r.internal_notes) && (
                      <div className="mt-2 rounded bg-amber-50 px-2.5 py-1.5 text-[11px] text-amber-900">
                        Internal Note: {String(r.internal_notes)}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 9. PAYMENTS VERIFICATION */}
          {tab === 'payments' && (
            <div className="overflow-x-auto rounded-xl border border-[#E6DDD0] bg-white">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E6DDD0] bg-slate-50 font-semibold text-slate-600">
                  <tr>
                    <th className="px-4 py-3">Client & Invoice</th>
                    <th className="px-4 py-3">Amount & Method</th>
                    <th className="px-4 py-3">Transaction Ref</th>
                    <th className="px-4 py-3">Proof</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Finance Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.payments.map((p) => (
                    <tr key={String(p.id)}>
                      <td className="px-4 py-3">
                        <div className="font-bold text-[#161412]">{String(p.business_name)}</div>
                        <div className="font-mono text-slate-500">{String(p.invoice_number)}</div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-mono font-bold tabular-nums">
                          {String(p.currency)} {Number(p.amount).toLocaleString()}
                        </div>
                        <div className="uppercase text-slate-500">
                          {String(p.method).replace(/_/g, ' ')}
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono">{String(p.transaction_ref)}</td>
                      <td className="px-4 py-3">
                        {p.proof_data_url ? (
                          <a
                            href={String(p.proof_data_url)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-semibold text-[#9A6F42] hover:underline"
                          >
                            View Proof
                          </a>
                        ) : (
                          <span className="text-slate-400">None</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <StatusTag value={String(p.status)} />
                      </td>
                      <td className="px-4 py-3">
                        {p.status === 'pending_verification' ? (
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                apiCall(
                                  '/api/payments',
                                  'PATCH',
                                  {paymentId: p.id, action: 'verify'},
                                  'Payment verified and receipt issued.'
                                )
                              }
                              className="rounded bg-emerald-700 px-3 py-1 font-semibold text-white hover:bg-emerald-800"
                            >
                              Verify
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                apiCall(
                                  '/api/payments',
                                  'PATCH',
                                  {
                                    paymentId: p.id,
                                    action: 'reject',
                                    rejectionReason: 'Transaction reference not matched in bank statement.',
                                  },
                                  'Payment rejected.'
                                )
                              }
                              className="rounded border border-rose-300 bg-rose-50 px-3 py-1 font-semibold text-rose-800"
                            >
                              Reject
                            </button>
                          </div>
                        ) : (
                          <span className="font-mono text-slate-500">
                            {String(p.receipt_number || 'Processed')}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* 10. INVOICES */}
          {tab === 'invoices' && (
            <div className="space-y-6">
              <div className="grid gap-6 lg:grid-cols-2">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    apiCall(
                      '/api/admin/clients',
                      'PATCH',
                      {
                        action: 'create_invoice',
                        clientId: invClientId,
                        installmentLabel: invLabel,
                        totalAmount: Number(invAmount),
                        dueDate: invDue,
                      },
                      'Custom invoice created and client notified.'
                    );
                  }}
                  className="space-y-3 rounded-xl border border-[#E6DDD0] bg-white p-5"
                >
                  <h2 className="text-sm font-bold text-[#161412]">Create Custom Invoice</h2>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <select
                      value={invClientId}
                      onChange={(e) => setInvClientId(e.target.value)}
                      className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                    >
                      {data.clients.map((c) => (
                        <option key={String(c.id)} value={String(c.id)}>
                          {String(c.business_name)}
                        </option>
                      ))}
                    </select>
                    <input
                      required
                      value={invLabel}
                      onChange={(e) => setInvLabel(e.target.value)}
                      placeholder="Label"
                      className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                    />
                    <input
                      required
                      type="number"
                      value={invAmount}
                      onChange={(e) => setInvAmount(e.target.value)}
                      placeholder="Amount PKR"
                      className="rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs"
                    />
                    <input
                      required
                      type="date"
                      value={invDue}
                      onChange={(e) => setInvDue(e.target.value)}
                      className="rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs"
                    />
                  </div>
                  <button
                    type="submit"
                    className="rounded-lg bg-[#B48453] px-4 py-2 text-xs font-semibold text-white"
                  >
                    Issue Invoice
                  </button>
                </form>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    apiCall(
                      '/api/admin/clients',
                      'PATCH',
                      {
                        action: 'record_direct_payment',
                        invoiceId: dirInvId,
                        amount: Number(dirAmount),
                        method: dirMethod,
                        transactionRef: dirRef,
                      },
                      'Direct payment recorded and receipt issued.'
                    );
                  }}
                  className="space-y-3 rounded-xl border border-[#E6DDD0] bg-white p-5"
                >
                  <h2 className="text-sm font-bold text-[#161412]">Record Direct Cash / Bank Payment</h2>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <select
                      value={dirInvId}
                      onChange={(e) => setDirInvId(e.target.value)}
                      className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                    >
                      {data.invoices.map((i) => (
                        <option key={String(i.id)} value={String(i.id)}>
                          {String(i.invoice_number)} — {String(i.business_name)}
                        </option>
                      ))}
                    </select>
                    <input
                      required
                      type="number"
                      value={dirAmount}
                      onChange={(e) => setDirAmount(e.target.value)}
                      placeholder="Amount"
                      className="rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs"
                    />
                    <select
                      value={dirMethod}
                      onChange={(e) => setDirMethod(e.target.value)}
                      className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                    >
                      <option value="bank_transfer">Bank Transfer</option>
                      <option value="jazzcash">JazzCash</option>
                      <option value="easypaisa">Easypaisa</option>
                      <option value="cash">Cash at Office</option>
                    </select>
                    <input
                      placeholder="Reference / Receipt Ref"
                      value={dirRef}
                      onChange={(e) => setDirRef(e.target.value)}
                      className="rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs"
                    />
                  </div>
                  <button
                    type="submit"
                    className="rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white"
                  >
                    Record Verified Payment
                  </button>
                </form>
              </div>

              <div className="overflow-x-auto rounded-xl border border-[#E6DDD0] bg-white">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#E6DDD0] bg-slate-50 font-semibold text-slate-600">
                    <tr>
                      <th className="px-4 py-3">Invoice</th>
                      <th className="px-4 py-3">Client</th>
                      <th className="px-4 py-3">Label</th>
                      <th className="px-4 py-3">Total / Paid</th>
                      <th className="px-4 py-3">Due</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Invoice PDF</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.invoices.map((inv) => (
                      <tr key={String(inv.id)}>
                        <td className="px-4 py-3 font-mono font-bold">{String(inv.invoice_number)}</td>
                        <td className="px-4 py-3">{String(inv.business_name)}</td>
                        <td className="px-4 py-3">{String(inv.installment_label)}</td>
                        <td className="px-4 py-3 font-mono tabular-nums">
                          {String(inv.currency)} {Number(inv.total_amount).toLocaleString()} /{' '}
                          {Number(inv.paid_amount).toLocaleString()}
                        </td>
                        <td className="px-4 py-3 font-mono tabular-nums">{String(inv.due_date)}</td>
                        <td className="px-4 py-3">
                          <StatusTag value={String(inv.status)} />
                        </td>
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            onClick={() =>
                              void downloadInvoicePdf({
                                invoice_number: String(inv.invoice_number),
                                package_name: String(inv.package_name),
                                billing_period: String(inv.billing_period),
                                installment_label: String(inv.installment_label),
                                total_amount: Number(inv.total_amount),
                                paid_amount: Number(inv.paid_amount),
                                currency: String(inv.currency),
                                due_date: String(inv.due_date),
                                status: String(inv.status),
                                client_name: String(inv.client_name || ''),
                                business_name: String(inv.business_name || ''),
                                client_email: String(inv.client_email || ''),
                                client_whatsapp: String(inv.client_whatsapp || ''),
                                client_address: [inv.client_address, inv.client_city, inv.client_country]
                                  .filter(Boolean)
                                  .map(String)
                                  .join(', '),
                                notes: inv.notes ? String(inv.notes) : undefined,
                              })
                            }
                            className="inline-flex items-center gap-1 rounded border border-[#D8CEC0] px-2.5 py-1 text-[11px] font-medium text-[#161412] hover:bg-[#FAF7F2]"
                          >
                            <Download className="h-3 w-3" />
                            PDF
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 11. CONTRACTS */}
          {tab === 'contracts' && (
            <div className="space-y-4">
              {data.contracts.map((c) => {
                let deliverables: string[] = [];
                try {
                  deliverables = JSON.parse(String(c.deliverables_json || '[]'));
                } catch {
                  deliverables = [];
                }
                return (
                  <div key={String(c.id)} className="rounded-xl border border-[#E6DDD0] bg-white p-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <span className="font-mono text-xs font-bold text-[#161412]">
                          {String(c.contract_number)}
                        </span>
                        <h3 className="text-sm font-bold text-[#161412]">
                          {String(c.business_name)} — {String(c.package_name)}
                        </h3>
                        <p className="text-xs text-slate-500">
                          Signed by {String(c.signer_name)} · {String(c.signed_at).slice(0, 10)} · IP{' '}
                          {String(c.signer_ip)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          downloadContractPdf({
                            contract_number: String(c.contract_number),
                            version: Number(c.version),
                            package_name: String(c.package_name),
                            monthly_price: Number(c.monthly_price),
                            currency: String(c.currency),
                            payment_terms: String(c.payment_terms),
                            deliverables,
                            start_date: String(c.start_date),
                            body_text: String(c.body_text),
                            signer_name: String(c.signer_name),
                            signature_data_url: String(c.signature_data_url),
                            signed_at: String(c.signed_at),
                            signer_ip: String(c.signer_ip),
                            client_name: String(c.client_name || ''),
                            business_name: String(c.business_name || ''),
                            client_email: String(c.client_email || ''),
                            client_whatsapp: String(c.client_whatsapp || ''),
                            client_address: [c.client_address, c.client_city, c.client_country]
                              .filter(Boolean)
                              .map(String)
                              .join(', '),
                            special_requirements: String(c.special_requirements || ''),
                          })
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Download PDF
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* 12. TEAM & 9-ROLE RBAC */}
          {tab === 'team' && (
            <div className="space-y-6">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const ok = await apiCall(
                    '/api/admin/team',
                    'POST',
                    {
                      fullName: staffName,
                      email: staffEmail,
                      password: staffPass,
                      role: staffRole,
                    },
                    'Team member added.'
                  );
                  if (ok) {
                    setStaffName('');
                    setStaffEmail('');
                    setStaffPass('');
                  }
                }}
                className="flex flex-wrap items-end gap-3 rounded-xl border border-[#E6DDD0] bg-white p-5"
              >
                <input
                  required
                  placeholder="Staff Full Name"
                  value={staffName}
                  onChange={(e) => setStaffName(e.target.value)}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
                <input
                  required
                  type="email"
                  placeholder="Staff Email"
                  value={staffEmail}
                  onChange={(e) => setStaffEmail(e.target.value)}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
                <input
                  required
                  type="password"
                  minLength={8}
                  placeholder="Password (8+ chars)"
                  value={staffPass}
                  onChange={(e) => setStaffPass(e.target.value)}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
                <select
                  value={staffRole}
                  onChange={(e) => setStaffRole(e.target.value)}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                >
                  {STAFF_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {r.replace(/_/g, ' ').toUpperCase()}
                    </option>
                  ))}
                </select>
                <button
                  type="submit"
                  className="rounded-lg bg-[#B48453] px-4 py-2 text-xs font-semibold text-white"
                >
                  Create Staff Account
                </button>
              </form>

              <div className="overflow-x-auto rounded-xl border border-[#E6DDD0] bg-white">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#E6DDD0] bg-slate-50 font-semibold text-slate-600">
                    <tr>
                      <th className="px-4 py-3">Staff Member</th>
                      <th className="px-4 py-3">RBAC Role</th>
                      <th className="px-4 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.team.map((tm) => (
                      <tr key={String(tm.id)}>
                        <td className="px-4 py-3">
                          <div className="font-bold text-[#161412]">{String(tm.full_name)}</div>
                          <div className="text-slate-500">{String(tm.email)}</div>
                        </td>
                        <td className="px-4 py-3">
                          <select
                            value={String(tm.role)}
                            onChange={(e) =>
                              apiCall(
                                '/api/admin/team',
                                'PATCH',
                                {id: tm.id, role: e.target.value},
                                'Role updated.'
                              )
                            }
                            className="rounded border border-slate-300 px-2 py-1 text-xs"
                          >
                            {STAFF_ROLES.map((r) => (
                              <option key={r} value={r}>
                                {r.replace(/_/g, ' ')}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-4 py-3">
                          <select
                            value={String(tm.status)}
                            onChange={(e) =>
                              apiCall(
                                '/api/admin/team',
                                'PATCH',
                                {id: tm.id, status: e.target.value},
                                'Staff status updated.'
                              )
                            }
                            className="rounded border border-slate-300 px-2 py-1 text-xs"
                          >
                            <option value="active">Active</option>
                            <option value="suspended">Suspended</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 13. CREDENTIALS VAULT */}
          {tab === 'credentials' && (
            <div className="grid gap-6 lg:grid-cols-5">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const ok = await apiCall(
                    '/api/credentials',
                    'POST',
                    {
                      clientId: vClientId,
                      label: vLabel,
                      category: vCat,
                      username: vUser,
                      loginUrl: vUrl,
                      secret: vSecret,
                    },
                    'Client credential encrypted and stored.'
                  );
                  if (ok) {
                    setVLabel('');
                    setVUser('');
                    setVSecret('');
                    setVUrl('');
                  }
                }}
                className="space-y-3 rounded-xl border border-[#E6DDD0] bg-white p-5 lg:col-span-2"
              >
                <h2 className="text-sm font-bold text-[#161412]">Store Encrypted Client Credential</h2>
                <select
                  value={vClientId}
                  onChange={(e) => setVClientId(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                >
                  {data.clients.map((c) => (
                    <option key={String(c.id)} value={String(c.id)}>
                      {String(c.business_name)}
                    </option>
                  ))}
                </select>
                <input
                  required
                  placeholder="Label (e.g., Hosting cPanel)"
                  value={vLabel}
                  onChange={(e) => setVLabel(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
                <input
                  required
                  placeholder="Category"
                  value={vCat}
                  onChange={(e) => setVCat(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
                <input
                  placeholder="Login URL"
                  value={vUrl}
                  onChange={(e) => setVUrl(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
                <input
                  placeholder="Username"
                  value={vUser}
                  onChange={(e) => setVUser(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
                <input
                  required
                  type="password"
                  placeholder="Secret / Password"
                  value={vSecret}
                  onChange={(e) => setVSecret(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs"
                />
                <button
                  type="submit"
                  className="w-full rounded-lg bg-[#161412] px-4 py-2 text-xs font-semibold text-white"
                >
                  Encrypt & Save
                </button>
              </form>

              <div className="space-y-3 lg:col-span-3">
                {vaultCreds.map((vc) => {
                  const secret = vaultRevealed[vc.id];
                  return (
                    <div key={vc.id} className="rounded-xl border border-[#E6DDD0] bg-white p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="text-xs font-semibold text-[#9A6F42]">
                            {vc.business_name || vc.client_id} · {vc.category}
                          </div>
                          <div className="text-sm font-bold text-[#161412]">{vc.label}</div>
                          <div className="text-xs text-slate-500">User: {vc.username || 'N/A'}</div>
                        </div>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={async () => {
                              if (secret) {
                                setVaultRevealed((p) => {
                                  const n = {...p};
                                  delete n[vc.id];
                                  return n;
                                });
                                return;
                              }
                              const res = await authFetch(`/api/credentials/${vc.id}/reveal`, {
                                method: 'POST',
                              });
                              const out = await res.json();
                              if (res.ok && out.secret) {
                                setVaultRevealed((p) => ({...p, [vc.id]: out.secret}));
                              }
                            }}
                            className="inline-flex items-center gap-1 rounded border border-slate-300 px-2.5 py-1 text-xs"
                          >
                            {secret ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                            {secret ? 'Hide' : 'Reveal'}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              apiCall(`/api/credentials?id=${vc.id}`, 'DELETE', undefined, 'Credential revoked.')
                            }
                            className="rounded border border-rose-200 px-2 py-1 text-xs text-rose-700"
                          >
                            Revoke
                          </button>
                        </div>
                      </div>
                      {secret && (
                        <div className="mt-2 flex items-center justify-between rounded bg-[#161412] px-3 py-1.5 font-mono text-xs text-emerald-300">
                          <span>{secret}</span>
                          <button
                            type="button"
                            onClick={() => navigator.clipboard.writeText(secret)}
                            className="inline-flex items-center gap-1 text-white"
                          >
                            <Copy className="h-3 w-3" /> Copy
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 14. CLIENT APPROVALS */}
          {tab === 'approvals' && (
            <div className="space-y-6">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const ok = await apiCall(
                    '/api/approvals',
                    'POST',
                    {
                      clientId: aprClientId,
                      category: aprCat,
                      title: aprTitle,
                      description: aprDesc,
                      assetUrl: aprAsset || undefined,
                    },
                    'Deliverable submitted for client approval.'
                  );
                  if (ok) {
                    setAprTitle('');
                    setAprDesc('');
                    setAprAsset('');
                  }
                }}
                className="space-y-3 rounded-xl border border-[#E6DDD0] bg-white p-5"
              >
                <h2 className="text-sm font-bold text-[#161412]">Send Deliverable for Client Approval</h2>
                <div className="grid gap-3 sm:grid-cols-3">
                  <select
                    value={aprClientId}
                    onChange={(e) => setAprClientId(e.target.value)}
                    className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  >
                    {data.clients.map((c) => (
                      <option key={String(c.id)} value={String(c.id)}>
                        {String(c.business_name)}
                      </option>
                    ))}
                  </select>
                  <select
                    value={aprCat}
                    onChange={(e) => setAprCat(e.target.value)}
                    className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  >
                    <option value="social_post">Social Post</option>
                    <option value="ad_creative">Ad Creative</option>
                    <option value="website_design">Website Design</option>
                    <option value="content_draft">Content Draft</option>
                    <option value="other">Other</option>
                  </select>
                  <input
                    required
                    placeholder="Deliverable Title"
                    value={aprTitle}
                    onChange={(e) => setAprTitle(e.target.value)}
                    className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>
                <input
                  placeholder="Preview Asset URL (optional)"
                  value={aprAsset}
                  onChange={(e) => setAprAsset(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
                <textarea
                  required
                  rows={2}
                  placeholder="Description & review notes for the client"
                  value={aprDesc}
                  onChange={(e) => setAprDesc(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-[#B48453] px-4 py-2 text-xs font-semibold text-white"
                >
                  Send for Approval
                </button>
              </form>

              <div className="space-y-3">
                {allApprovals.map((a) => (
                  <div key={a.id} className="rounded-xl border border-[#E6DDD0] bg-white p-4">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-[#161412]">
                        {a.business_name || a.client_id} — {a.title}
                      </span>
                      <StatusTag value={a.status} />
                    </div>
                    <p className="mt-1 text-xs text-slate-600">{a.description}</p>
                    {a.client_feedback && (
                      <div className="mt-2 rounded bg-slate-50 px-3 py-1.5 text-xs text-slate-800">
                        Client Feedback: {a.client_feedback}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 15. SUPPORT TICKETS */}
          {tab === 'support' && (
            <div className="overflow-x-auto rounded-xl border border-[#E6DDD0] bg-white">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E6DDD0] bg-slate-50 font-semibold text-slate-600">
                  <tr>
                    <th className="px-4 py-3">Ticket</th>
                    <th className="px-4 py-3">Client</th>
                    <th className="px-4 py-3">Subject & Issue</th>
                    <th className="px-4 py-3">Priority / Source</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.tickets.map((t) => (
                    <tr key={String(t.id)}>
                      <td className="px-4 py-3 font-mono font-bold">{String(t.ticket_number)}</td>
                      <td className="px-4 py-3">{String(t.business_name || '')}</td>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-[#161412]">{String(t.subject)}</div>
                        <div className="text-slate-600">{String(t.description)}</div>
                      </td>
                      <td className="px-4 py-3">
                        <StatusTag value={String(t.priority)} />
                        <span className="ml-2 text-slate-500">{String(t.source)}</span>
                      </td>
                      <td className="px-4 py-3">
                        <select
                          value={String(t.status)}
                          onChange={(e) =>
                            apiCall(
                              '/api/tickets',
                              'PATCH',
                              {id: t.id, status: e.target.value},
                              'Ticket updated.'
                            )
                          }
                          className="rounded border border-slate-300 px-2 py-1 text-xs"
                        >
                          <option value="open">Open</option>
                          <option value="in_progress">In Progress</option>
                          <option value="resolved">Resolved</option>
                          <option value="closed">Closed</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* 16. MESSAGES */}
          {tab === 'messages' && (
            <div className="grid gap-6 lg:grid-cols-3">
              <div className="rounded-xl border border-[#E6DDD0] bg-white p-4">
                <h2 className="text-xs font-bold uppercase tracking-wide text-slate-500">
                  Client Workspaces
                </h2>
                <div className="mt-3 space-y-1">
                  {data.clients.map((c) => (
                    <button
                      key={String(c.id)}
                      type="button"
                      onClick={() => setMsgClientId(String(c.id))}
                      className={`w-full rounded-lg px-3 py-2 text-left text-xs font-medium ${
                        msgClientId === String(c.id)
                          ? 'bg-[#B48453] text-white'
                          : 'text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {String(c.business_name)}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex h-[500px] flex-col rounded-xl border border-[#E6DDD0] bg-white lg:col-span-2">
                <div className="flex-1 space-y-3 overflow-y-auto p-5">
                  {msgThread.map((m) => {
                    const isStaff = m.sender_role !== 'client';
                    return (
                      <div key={m.id} className={`flex ${isStaff ? 'justify-end' : 'justify-start'}`}>
                        <div
                          className={`max-w-md rounded-xl border px-4 py-2.5 text-xs ${
                            isStaff
                              ? 'border-[#161412] bg-[#161412] text-white'
                              : 'border-[#E6DDD0] bg-slate-50 text-slate-900'
                          }`}
                        >
                          <div className="font-semibold opacity-80">{m.sender_name}</div>
                          <p className="mt-1">{m.body}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!msgReply.trim() || !msgClientId) return;
                    const res = await authFetch('/api/messages', {
                      method: 'POST',
                      body: JSON.stringify({clientId: msgClientId, body: msgReply.trim()}),
                    });
                    if (res.ok) {
                      setMsgReply('');
                      await loadMessagesForClient(msgClientId);
                    }
                  }}
                  className="flex gap-2 border-t border-[#E6DDD0] p-3"
                >
                  <input
                    value={msgReply}
                    onChange={(e) => setMsgReply(e.target.value)}
                    placeholder="Reply to client..."
                    className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1 rounded-lg bg-[#B48453] px-4 py-2 text-xs font-semibold text-white"
                  >
                    <Send className="h-3.5 w-3.5" />
                    Send
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* 15B. LIVE VISITOR CHAT DESK */}
          {tab === 'live-chat' && (
            <AdminLiveChatDesk
              authFetch={authFetch}
              initialSessionId={searchParams.get('session') || undefined}
              cmsDraft={cmsDraft}
              onSaveNotifyEmail={async (emailVal) => {
                const nextCms = {
                  ...cmsDraft,
                  integrations: {
                    ...integrationsConfig,
                    liveAgentNotifyEmail: emailVal,
                  },
                };
                setCmsDraft(nextCms);
                await apiCall(
                  '/api/admin/cms',
                  'POST',
                  {entity: 'site_config', data: nextCms},
                  `Live chat Gmail alert target saved (${emailVal || 'default'}).`
                );
              }}
              onFlash={flash}
            />
          )}

          {/* 17. BROADCAST NOTIFICATIONS */}
          {tab === 'notifications' && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const ok = await apiCall(
                  '/api/notifications',
                  'POST',
                  {
                    target: ntfTarget,
                    type: ntfType,
                    title: ntfTitle,
                    body: ntfBody,
                  },
                  'Notification broadcast dispatched.'
                );
                if (ok) {
                  setNtfTitle('');
                  setNtfBody('');
                }
              }}
              className="max-w-xl space-y-4 rounded-xl border border-[#E6DDD0] bg-white p-6"
            >
              <h2 className="text-base font-bold text-[#161412]">Send Broadcast Alert</h2>
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={ntfTarget}
                  onChange={(e) =>
                    setNtfTarget(e.target.value as 'all_clients' | 'selected_clients' | 'team')
                  }
                  className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                >
                  <option value="all_clients">All Active Clients</option>
                  <option value="team">Internal Staff Team</option>
                </select>
                <select
                  value={ntfType}
                  onChange={(e) => setNtfType(e.target.value)}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                >
                  <option value="announcement">Announcement</option>
                  <option value="payment_reminder">Payment Reminder</option>
                  <option value="maintenance">Maintenance Notice</option>
                </select>
              </div>
              <input
                required
                placeholder="Alert Title"
                value={ntfTitle}
                onChange={(e) => setNtfTitle(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
              <textarea
                required
                rows={3}
                placeholder="Notification message..."
                value={ntfBody}
                onChange={(e) => setNtfBody(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
              <button
                type="submit"
                className="rounded-lg bg-[#B48453] px-5 py-2.5 text-xs font-semibold text-white"
              >
                Dispatch Notification
              </button>
            </form>
          )}

          {/* 18. WEBSITE CMS & PAYMENT SETTINGS */}
          {tab === 'cms' && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                apiCall(
                  '/api/admin/cms',
                  'POST',
                  {entity: 'site_config', data: cmsDraft},
                  'Website CMS & payment account configuration saved.'
                );
              }}
              className="space-y-6 rounded-xl border border-[#E6DDD0] bg-white p-6"
            >
              <h2 className="text-base font-bold text-[#161412]">
                Website CMS, Contact Info & Official Payment Accounts
              </h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Brand Name</label>
                  <input
                    value={String(cmsDraft.brandName || '')}
                    onChange={(e) => setCmsDraft({...cmsDraft, brandName: e.target.value})}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Support Email</label>
                  <input
                    value={String(cmsDraft.email || '')}
                    onChange={(e) => setCmsDraft({...cmsDraft, email: e.target.value})}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    WhatsApp Number (digits only)
                  </label>
                  <input
                    value={String(cmsDraft.whatsappNumber || '')}
                    onChange={(e) => setCmsDraft({...cmsDraft, whatsappNumber: e.target.value})}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Office Address</label>
                  <input
                    value={String(cmsDraft.address || '')}
                    onChange={(e) => setCmsDraft({...cmsDraft, address: e.target.value})}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Bank Name</label>
                  <input
                    value={pmConfig.bankTransfer?.bankName || ''}
                    onChange={(e) =>
                      setCmsDraft({
                        ...cmsDraft,
                        paymentMethods: {
                          ...pmConfig,
                          bankTransfer: {...pmConfig.bankTransfer, bankName: e.target.value},
                        },
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Account Title</label>
                  <input
                    value={pmConfig.bankTransfer?.accountTitle || ''}
                    onChange={(e) =>
                      setCmsDraft({
                        ...cmsDraft,
                        paymentMethods: {
                          ...pmConfig,
                          bankTransfer: {...pmConfig.bankTransfer, accountTitle: e.target.value},
                        },
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Bank Account / IBAN
                  </label>
                  <input
                    value={pmConfig.bankTransfer?.accountNumber || ''}
                    onChange={(e) =>
                      setCmsDraft({
                        ...cmsDraft,
                        paymentMethods: {
                          ...pmConfig,
                          bankTransfer: {...pmConfig.bankTransfer, accountNumber: e.target.value},
                        },
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">JazzCash Number</label>
                  <input
                    value={pmConfig.jazzCash?.number || ''}
                    onChange={(e) =>
                      setCmsDraft({
                        ...cmsDraft,
                        paymentMethods: {
                          ...pmConfig,
                          jazzCash: {...pmConfig.jazzCash, number: e.target.value},
                        },
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Easypaisa Number</label>
                  <input
                    value={pmConfig.easypaisa?.number || ''}
                    onChange={(e) =>
                      setCmsDraft({
                        ...cmsDraft,
                        paymentMethods: {
                          ...pmConfig,
                          easypaisa: {...pmConfig.easypaisa, number: e.target.value},
                        },
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={Boolean(cmsDraft.showVerifiedMetrics)}
                  onChange={(e) =>
                    setCmsDraft({...cmsDraft, showVerifiedMetrics: e.target.checked})
                  }
                />
                Publish verified agency metrics strip on public homepage
              </label>

              <button
                type="submit"
                className="rounded-lg bg-[#B48453] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#9A6F42]"
              >
                Save Website CMS Configuration
              </button>
            </form>
          )}

          {/* 19. SERVICES CMS */}
          {tab === 'services' && (
            <div className="space-y-3">
              {data.services.map((s) => (
                <div key={String(s.id)} className="rounded-xl border border-[#E6DDD0] bg-white p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-mono text-xs text-[#9A6F42]">{String(s.route_path)}</span>
                      <h3 className="text-sm font-bold text-[#161412]">{String(s.title)}</h3>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        apiCall(
                          '/api/admin/cms',
                          'POST',
                          {
                            entity: 'service_page',
                            data: {
                              ...s,
                              is_published: !Number(s.is_published),
                            },
                          },
                          'Service publish state updated.'
                        )
                      }
                      className="rounded border border-slate-300 px-3 py-1 text-xs font-semibold"
                    >
                      {Number(s.is_published) ? 'Published' : 'Hidden'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* 20. BLOG & FAQS */}
          {tab === 'blog' && (
            <div className="space-y-6">
              <div className="grid gap-6 lg:grid-cols-2">
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const ok = await apiCall(
                      '/api/admin/cms',
                      'POST',
                      {
                        entity: 'blog_post',
                        data: {
                          title: blogTitle,
                          category: blogCat,
                          excerpt: blogExcerpt,
                          content: blogContent,
                        },
                      },
                      'Blog post published.'
                    );
                    if (ok) {
                      setBlogTitle('');
                      setBlogExcerpt('');
                      setBlogContent('');
                    }
                  }}
                  className="space-y-3 rounded-xl border border-[#E6DDD0] bg-white p-5"
                >
                  <h2 className="text-sm font-bold text-[#161412]">Publish New Blog Article</h2>
                  <input
                    required
                    placeholder="Article Title"
                    value={blogTitle}
                    onChange={(e) => setBlogTitle(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                  <input
                    required
                    placeholder="Category"
                    value={blogCat}
                    onChange={(e) => setBlogCat(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                  <input
                    required
                    placeholder="Short Excerpt"
                    value={blogExcerpt}
                    onChange={(e) => setBlogExcerpt(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                  <textarea
                    required
                    rows={3}
                    placeholder="Article Body"
                    value={blogContent}
                    onChange={(e) => setBlogContent(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                  <button
                    type="submit"
                    className="rounded-lg bg-[#B48453] px-4 py-2 text-xs font-semibold text-white"
                  >
                    Publish Article
                  </button>
                </form>

                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const ok = await apiCall(
                      '/api/admin/cms',
                      'POST',
                      {entity: 'faq', data: {question: faqQ, answer: faqA}},
                      'FAQ published.'
                    );
                    if (ok) {
                      setFaqQ('');
                      setFaqA('');
                    }
                  }}
                  className="space-y-3 rounded-xl border border-[#E6DDD0] bg-white p-5"
                >
                  <h2 className="text-sm font-bold text-[#161412]">Add Public FAQ</h2>
                  <input
                    required
                    placeholder="Question"
                    value={faqQ}
                    onChange={(e) => setFaqQ(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                  <textarea
                    required
                    rows={4}
                    placeholder="Answer"
                    value={faqA}
                    onChange={(e) => setFaqA(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                  <button
                    type="submit"
                    className="rounded-lg bg-[#161412] px-4 py-2 text-xs font-semibold text-white"
                  >
                    Add FAQ
                  </button>
                </form>
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                {data.blogs.map((b) => (
                  <div
                    key={String(b.id)}
                    className="flex items-start justify-between rounded-xl border border-[#E6DDD0] bg-white p-4"
                  >
                    <div>
                      <span className="font-mono text-[11px] text-[#9A6F42]">
                        /blog-details/{String(b.slug)}
                      </span>
                      <h3 className="text-sm font-bold text-[#161412]">{String(b.title)}</h3>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        apiCall(
                          `/api/admin/cms?entity=blog_post&id=${String(b.id)}`,
                          'DELETE',
                          undefined,
                          'Post removed.'
                        )
                      }
                      className="rounded border border-rose-200 p-1.5 text-rose-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 21. PORTFOLIO & TESTIMONIALS */}
          {tab === 'portfolio' && (
            <div className="space-y-6">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const ok = await apiCall(
                    '/api/admin/cms',
                    'POST',
                    {
                      entity: 'portfolio',
                      data: {
                        title: prtTitle,
                        category: prtCat,
                        client_industry: prtIndustry,
                        summary: prtSummary,
                      },
                    },
                    'Portfolio project added.'
                  );
                  if (ok) {
                    setPrtTitle('');
                    setPrtSummary('');
                  }
                }}
                className="flex flex-wrap items-end gap-3 rounded-xl border border-[#E6DDD0] bg-white p-5"
              >
                <input
                  required
                  placeholder="Case Study Title"
                  value={prtTitle}
                  onChange={(e) => setPrtTitle(e.target.value)}
                  className="min-w-[200px] flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
                <input
                  required
                  placeholder="Category"
                  value={prtCat}
                  onChange={(e) => setPrtCat(e.target.value)}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
                <input
                  required
                  placeholder="Industry"
                  value={prtIndustry}
                  onChange={(e) => setPrtIndustry(e.target.value)}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
                <input
                  required
                  placeholder="Summary"
                  value={prtSummary}
                  onChange={(e) => setPrtSummary(e.target.value)}
                  className="min-w-[220px] flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-[#B48453] px-4 py-2 text-xs font-semibold text-white"
                >
                  Add Case Study
                </button>
              </form>

              <div className="grid gap-3 md:grid-cols-2">
                {data.portfolio.map((p) => (
                  <div
                    key={String(p.id)}
                    className="flex items-start justify-between rounded-xl border border-[#E6DDD0] bg-white p-4"
                  >
                    <div>
                      <span className="text-xs font-medium text-[#9A6F42]">
                        {String(p.category)} · {String(p.client_industry)}
                      </span>
                      <h3 className="text-sm font-bold text-[#161412]">{String(p.title)}</h3>
                      <p className="mt-1 text-xs text-slate-600">{String(p.summary)}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        apiCall(
                          `/api/admin/cms?entity=portfolio&id=${String(p.id)}`,
                          'DELETE',
                          undefined,
                          'Case study removed.'
                        )
                      }
                      className="rounded border border-rose-200 p-1.5 text-rose-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 22. SEO, REDIRECTS & MEDIA */}
          {tab === 'seo' && (
            <div className="space-y-6">
              <div className="grid gap-6 lg:grid-cols-2">
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const ok = await apiCall(
                      '/api/admin/cms',
                      'POST',
                      {entity: 'redirect', data: {source_path: rdrSrc, target_path: rdrDest}},
                      '301 Redirect added.'
                    );
                    if (ok) {
                      setRdrSrc('');
                      setRdrDest('');
                    }
                  }}
                  className="space-y-3 rounded-xl border border-[#E6DDD0] bg-white p-5"
                >
                  <h2 className="text-sm font-bold text-[#161412]">Add 301 Redirect</h2>
                  <div className="flex gap-2">
                    <input
                      required
                      placeholder="/old-path"
                      value={rdrSrc}
                      onChange={(e) => setRdrSrc(e.target.value)}
                      className="flex-1 rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs"
                    />
                    <input
                      required
                      placeholder="/new-path"
                      value={rdrDest}
                      onChange={(e) => setRdrDest(e.target.value)}
                      className="flex-1 rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs"
                    />
                    <button
                      type="submit"
                      className="rounded-lg bg-[#B48453] px-4 py-2 text-xs font-semibold text-white"
                    >
                      Add
                    </button>
                  </div>
                  <div className="divide-y divide-slate-100 text-xs">
                    {data.redirects.map((r) => (
                      <div key={String(r.id)} className="flex items-center justify-between py-2 font-mono">
                        <span>
                          {String(r.source_path)} → {String(r.target_path)}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            apiCall(`/api/admin/cms?entity=redirect&id=${String(r.id)}`, 'DELETE')
                          }
                          className="text-rose-700"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                </form>

                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const ok = await apiCall(
                      '/api/admin/cms',
                      'POST',
                      {entity: 'media', data: {title: medTitle, url: medUrl}},
                      'Media asset added.'
                    );
                    if (ok) {
                      setMedTitle('');
                      setMedUrl('');
                    }
                  }}
                  className="space-y-3 rounded-xl border border-[#E6DDD0] bg-white p-5"
                >
                  <h2 className="text-sm font-bold text-[#161412]">Media Library</h2>
                  <div className="flex gap-2">
                    <input
                      required
                      placeholder="Asset Title"
                      value={medTitle}
                      onChange={(e) => setMedTitle(e.target.value)}
                      className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs"
                    />
                    <input
                      required
                      placeholder="/assets/..."
                      value={medUrl}
                      onChange={(e) => setMedUrl(e.target.value)}
                      className="flex-1 rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs"
                    />
                    <button
                      type="submit"
                      className="rounded-lg bg-[#161412] px-4 py-2 text-xs font-semibold text-white"
                    >
                      Save
                    </button>
                  </div>
                  <div className="divide-y divide-slate-100 text-xs">
                    {data.media.map((m) => (
                      <div key={String(m.id)} className="flex items-center justify-between py-2">
                        <span className="font-medium">{String(m.title)}</span>
                        <span className="font-mono text-slate-500">{String(m.url)}</span>
                      </div>
                    ))}
                  </div>
                </form>
              </div>

              <div className="overflow-x-auto rounded-xl border border-[#E6DDD0] bg-white">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#E6DDD0] bg-slate-50 font-semibold text-slate-600">
                    <tr>
                      <th className="px-4 py-3">Route</th>
                      <th className="px-4 py-3">Meta Title</th>
                      <th className="px-4 py-3">Focus Keyword</th>
                      <th className="px-4 py-3">Robots</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.seo.map((row) => (
                      <tr key={String(row.id)}>
                        <td className="px-4 py-3 font-mono font-bold text-[#9A6F42]">
                          {String(row.route_path)}
                        </td>
                        <td className="px-4 py-3">{String(row.meta_title)}</td>
                        <td className="px-4 py-3">{String(row.focus_keyword || '')}</td>
                        <td className="px-4 py-3 font-mono">{String(row.robots)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 23. MYSQL, INTEGRATIONS & AUDIT LOGS */}
          {tab === 'integrations' && (
            <div className="space-y-6">
              <div className="rounded-xl border border-[#E6DDD0] bg-white p-6">
                <h2 className="text-base font-bold text-[#161412]">
                  Database Engine & Hostinger MySQL Readiness
                </h2>
                <div className="mt-4 grid gap-4 sm:grid-cols-3">
                  <div className="rounded-lg border border-[#E6DDD0] bg-slate-50 p-4">
                    <div className="text-xs text-slate-500">Active Runtime Adapter</div>
                    <div className="mt-1 font-mono text-base font-bold uppercase text-[#161412]">
                      {data.databaseEngine === 'mysql' ? 'MySQL (mysql2)' : 'SQLite Preview Fallback'}
                    </div>
                  </div>
                  <div className="rounded-lg border border-[#E6DDD0] bg-slate-50 p-4">
                    <div className="text-xs text-slate-500">MySQL Schema DDL</div>
                    <div className="mt-1 font-mono text-xs font-semibold text-slate-800">
                      database/schema.mysql.sql
                    </div>
                  </div>
                  <div className="rounded-lg border border-[#E6DDD0] bg-[#FAF7F2] p-4">
                    <div className="text-xs text-[#5C554D]">AI Support Agent</div>
                    <div className="mt-1 text-xs font-semibold text-[#161412]">
                      ADGO Built-in Knowledge Engine (API-Free + Optional Gemini)
                    </div>
                  </div>
                </div>
                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Google Analytics 4 ID
                    </label>
                    <input
                      value={String(integrationsConfig.googleAnalyticsId || '')}
                      onChange={(e) =>
                        setCmsDraft({
                          ...cmsDraft,
                          integrations: {...integrationsConfig, googleAnalyticsId: e.target.value},
                        })
                      }
                      placeholder="G-XXXXXXXXXX"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Google Search Console Verification
                    </label>
                    <input
                      value={String(integrationsConfig.gscVerificationTag || '')}
                      onChange={(e) =>
                        setCmsDraft({
                          ...cmsDraft,
                          integrations: {...integrationsConfig, gscVerificationTag: e.target.value},
                        })
                      }
                      placeholder="Verification meta content"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs"
                    />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    apiCall(
                      '/api/admin/cms',
                      'POST',
                      {entity: 'site_config', data: cmsDraft},
                      'Integration IDs saved.'
                    )
                  }
                  className="mt-4 rounded-lg bg-[#B48453] px-4 py-2 text-xs font-semibold text-white"
                >
                  Save Integration Settings
                </button>
              </div>

              <div className="overflow-x-auto rounded-xl border border-[#E6DDD0] bg-white">
                <div className="border-b border-[#E6DDD0] px-4 py-3 text-sm font-bold text-[#161412]">
                  Security & Operational Audit Logs
                </div>
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#E6DDD0] bg-slate-50 font-semibold text-slate-600">
                    <tr>
                      <th className="px-4 py-2.5">Timestamp</th>
                      <th className="px-4 py-2.5">Actor</th>
                      <th className="px-4 py-2.5">Action</th>
                      <th className="px-4 py-2.5">Target</th>
                      <th className="px-4 py-2.5">IP</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.auditLogs.map((log) => (
                      <tr key={String(log.id)}>
                        <td className="px-4 py-2.5 font-mono text-slate-500">
                          {String(log.created_at).slice(0, 19).replace('T', ' ')}
                        </td>
                        <td className="px-4 py-2.5">{String(log.actor_email || 'system')}</td>
                        <td className="px-4 py-2.5 font-mono font-semibold text-slate-900">
                          {String(log.action)}
                        </td>
                        <td className="px-4 py-2.5 font-mono text-slate-600">
                          {String(log.target_type || '')}:{String(log.target_id || '')}
                        </td>
                        <td className="px-4 py-2.5 font-mono text-slate-500">
                          {String(log.ip_address || '')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

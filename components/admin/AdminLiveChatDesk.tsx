'use client';

import React, {useCallback, useEffect, useState} from 'react';
import {
  Bot,
  CheckCircle2,
  Headset,
  Mail,
  RefreshCw,
  Send,
  Sparkles,
  UserCheck,
} from 'lucide-react';

interface LiveChatSessionRow {
  id: string;
  visitor_name: string | null;
  visitor_email: string | null;
  visitor_whatsapp: string | null;
  page_url: string | null;
  status: string;
  assigned_agent_id: string | null;
  assigned_agent_name: string | null;
  escalation_reason: string | null;
  email_alert_sent: number;
  email_alert_status: string | null;
  unread_by_admin: number;
  last_message_at: string;
  created_at: string;
}

interface LiveChatMessageRow {
  id: string;
  session_id: string;
  sender_type: 'visitor' | 'ai' | 'agent' | 'system';
  sender_name: string;
  body: string;
  created_at: string;
}

interface Props {
  authFetch: (url: string, options?: RequestInit) => Promise<Response>;
  initialSessionId?: string;
  cmsDraft: Record<string, unknown>;
  onSaveNotifyEmail: (email: string) => Promise<void>;
  onFlash: (type: 'ok' | 'err', text: string) => void;
}

function sessionBadgeClass(status: string) {
  if (status === 'waiting_agent') return 'border-amber-300 bg-amber-50 text-amber-900';
  if (status === 'agent_active') return 'border-emerald-300 bg-emerald-50 text-emerald-900';
  if (status === 'ai') return 'border-[#C59B6D] bg-[#FAF7F2] text-[#9A6F42]';
  return 'border-[#D8CEC0] bg-[#F5EFE6] text-[#5C554D]';
}

export function AdminLiveChatDesk({
  authFetch,
  initialSessionId,
  cmsDraft,
  onSaveNotifyEmail,
  onFlash,
}: Props) {
  const [sessions, setSessions] = useState<LiveChatSessionRow[]>([]);
  const [selectedId, setSelectedId] = useState<string>(initialSessionId || '');
  const [messages, setMessages] = useState<LiveChatMessageRow[]>([]);
  const [replyText, setReplyText] = useState('');
  const [sending, setSending] = useState(false);
  const [emailConfigured, setEmailConfigured] = useState(false);
  const [notifyRecipients, setNotifyRecipients] = useState<string[]>([]);

  const integrations = (cmsDraft.integrations || {}) as Record<string, unknown>;
  const [notifyEmailInput, setNotifyEmailInput] = useState(() =>
    String(integrations.liveAgentNotifyEmail || '')
  );

  const fetchSessionsAndThread = useCallback(
    async (sidOverride?: string) => {
      const targetId = sidOverride ?? selectedId;
      const url = targetId
        ? `/api/admin/live-chat?sessionId=${encodeURIComponent(targetId)}`
        : '/api/admin/live-chat';
      const res = await authFetch(url);
      if (!res.ok) return;
      const out = await res.json();
      const list = (out.sessions || []) as LiveChatSessionRow[];
      setSessions(list);
      setEmailConfigured(Boolean(out.emailConfigured));
      setNotifyRecipients(Array.isArray(out.notifyRecipients) ? out.notifyRecipients : []);

      if (!targetId && list.length > 0) {
        const firstId = list[0].id;
        setSelectedId(firstId);
        const threadRes = await authFetch(`/api/admin/live-chat?sessionId=${encodeURIComponent(firstId)}`);
        if (threadRes.ok) {
          const threadOut = await threadRes.json();
          setMessages(threadOut.messages || []);
        }
      } else if (Array.isArray(out.messages)) {
        setMessages(out.messages);
      }
    },
    [authFetch, selectedId]
  );

  useEffect(() => {
    let active = true;
    const initTimer = setTimeout(() => {
      if (active) void fetchSessionsAndThread();
    }, 0);
    const pollTimer = setInterval(() => {
      if (active) void fetchSessionsAndThread();
    }, 3000);
    return () => {
      active = false;
      clearTimeout(initTimer);
      clearInterval(pollTimer);
    };
  }, [fetchSessionsAndThread]);

  const activeSession = sessions.find((s) => s.id === selectedId) || null;

  async function runAction(action: string, extra?: Record<string, unknown>) {
    setSending(true);
    try {
      const res = await authFetch('/api/admin/live-chat', {
        method: 'POST',
        body: JSON.stringify({
          action,
          sessionId: selectedId || undefined,
          ...extra,
        }),
      });
      const out = await res.json();
      if (!res.ok) {
        onFlash('err', out.error || out.message || 'Action failed.');
        return;
      }
      if (action === 'test_email') {
        onFlash('ok', out.message || 'Test email sent.');
      } else if (action === 'resend_email') {
        onFlash(
          out.ok ? 'ok' : 'err',
          out.ok
            ? `Gmail alert sent to ${out.mailResult?.recipient}.`
            : `SMTP awaiting setup (${out.mailResult?.status || 'unconfigured'}).`
        );
      } else if (action === 'join') {
        onFlash('ok', 'You joined the live chat. The visitor sees your messages in real time.');
      } else if (action === 'resolve') {
        onFlash('ok', 'Live chat marked as resolved.');
      } else if (action === 'reopen_ai') {
        onFlash('ok', 'AI Assistant resumed handling this chat.');
      }
      if (Array.isArray(out.messages)) setMessages(out.messages);
      await fetchSessionsAndThread(selectedId);
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Gmail Alert Configuration Strip */}
      <div className="rounded-xl border border-[#E6DDD0] bg-white p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-[#9A6F42]">
              <Mail className="h-4 w-4" />
              <span>Gmail Live-Agent Handoff Alerts</span>
            </div>
            <p className="mt-1 text-xs text-[#4A453F]">
              When a visitor requests a live agent, ADGO sends an instant email alert with the transcript and a direct join link.
              {emailConfigured
                ? ' SMTP transport is active.'
                : ' Configure GMAIL_USER & GMAIL_APP_PASSWORD (or SMTP_URL) in environment variables to enable outbound Gmail.'}
            </p>
            {notifyRecipients.length > 0 && (
              <div className="mt-1 font-mono text-[11px] text-[#5C554D]">
                Active alert target: {notifyRecipients.join(', ')}
              </div>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={notifyEmailInput}
              onChange={(e) => setNotifyEmailInput(e.target.value)}
              placeholder="your-gmail@gmail.com"
              className="w-60 rounded-lg border border-[#D8CEC0] px-3 py-2 text-xs text-[#161412] focus:border-[#B48453] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => void onSaveNotifyEmail(notifyEmailInput.trim())}
              className="rounded-lg bg-[#161412] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#2A2520]"
            >
              Save Alert Gmail
            </button>
            <button
              type="button"
              disabled={sending}
              onClick={() => void runAction('test_email', {recipientEmail: notifyEmailInput.trim()})}
              className="rounded-lg border border-[#D8CEC0] bg-white px-3.5 py-2 text-xs font-semibold text-[#161412] hover:bg-[#FAF7F2] disabled:opacity-60"
            >
              Send Test Email
            </button>
          </div>
        </div>
      </div>

      {/* Live Queue & Conversation Panel */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="flex h-[580px] flex-col rounded-xl border border-[#E6DDD0] bg-white">
          <div className="flex items-center justify-between border-b border-[#E6DDD0] px-4 py-3">
            <h2 className="text-xs font-bold uppercase tracking-wide text-[#5C554D]">
              Live Visitor Sessions ({sessions.length})
            </h2>
            <button
              type="button"
              onClick={() => void fetchSessionsAndThread()}
              className="inline-flex items-center gap-1 rounded-md border border-[#E6DDD0] px-2 py-1 text-[11px] font-medium text-[#161412] hover:bg-[#FAF7F2]"
            >
              <RefreshCw className="h-3 w-3" />
              Refresh
            </button>
          </div>
          <div className="flex-1 space-y-1.5 overflow-y-auto p-3">
            {sessions.length === 0 ? (
              <div className="p-6 text-center text-xs text-[#5C554D]">
                No visitor chat sessions yet. Open the public site&apos;s Chat Assistant to start or test a live handoff.
              </div>
            ) : (
              sessions.map((s) => {
                const selected = s.id === selectedId;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      setSelectedId(s.id);
                      void fetchSessionsAndThread(s.id);
                    }}
                    className={`w-full rounded-xl border p-3 text-left transition-colors ${
                      selected
                        ? 'border-[#B48453] bg-[#FAF7F2]'
                        : 'border-[#E6DDD0] bg-white hover:bg-[#FAF7F2]/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs font-bold text-[#161412]">
                        {s.visitor_name || 'Website Visitor'}
                      </span>
                      <span
                        className={`shrink-0 rounded border px-1.5 py-0.5 text-[10px] font-semibold uppercase ${sessionBadgeClass(
                          s.status
                        )}`}
                      >
                        {s.status.replace(/_/g, ' ')}
                      </span>
                    </div>
                    {s.visitor_email && (
                      <div className="mt-1 truncate text-[11px] text-[#4A453F]">
                        {s.visitor_email}
                        {s.visitor_whatsapp ? ` · ${s.visitor_whatsapp}` : ''}
                      </div>
                    )}
                    {s.escalation_reason && (
                      <div className="mt-1 line-clamp-1 text-[11px] text-[#5C554D]">
                        {s.escalation_reason}
                      </div>
                    )}
                    <div className="mt-1.5 flex items-center justify-between text-[10px] text-[#7A7168]">
                      <span className="font-mono">{s.page_url || '/'}</span>
                      {Number(s.unread_by_admin) > 0 && (
                        <span className="rounded bg-rose-600 px-1.5 py-0.5 font-mono font-bold text-white tabular-nums">
                          {s.unread_by_admin} new
                        </span>
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        <div className="flex h-[580px] flex-col rounded-xl border border-[#E6DDD0] bg-white lg:col-span-2">
          {!activeSession ? (
            <div className="flex flex-1 flex-col items-center justify-center p-8 text-center text-sm text-[#5C554D]">
              <Headset className="mb-3 h-8 w-8 text-[#C59B6D]" />
              Select a visitor session on the left to inspect their AI transcript or join the live chat.
            </div>
          ) : (
            <>
              {/* Active Session Top Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E6DDD0] px-5 py-3.5">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-[#161412]">
                      {activeSession.visitor_name || 'Website Visitor'}
                    </h3>
                    <span
                      className={`rounded border px-2 py-0.5 text-[10px] font-bold uppercase ${sessionBadgeClass(
                        activeSession.status
                      )}`}
                    >
                      {activeSession.status.replace(/_/g, ' ')}
                    </span>
                  </div>
                  <div className="mt-0.5 text-xs text-[#5C554D]">
                    {activeSession.visitor_email || 'No email'} ·{' '}
                    {activeSession.visitor_whatsapp || 'No WhatsApp'} · Page: {activeSession.page_url || '/'}
                  </div>
                  <div className="mt-0.5 text-[11px] text-[#7A7168]">
                    Gmail Alert: {activeSession.email_alert_sent ? 'Sent' : activeSession.email_alert_status || 'Not triggered'}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {activeSession.status !== 'agent_active' && (
                    <button
                      type="button"
                      disabled={sending}
                      onClick={() => void runAction('join')}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                    >
                      <UserCheck className="h-3.5 w-3.5" />
                      Join Live Chat
                    </button>
                  )}
                  {activeSession.status !== 'resolved' && (
                    <button
                      type="button"
                      disabled={sending}
                      onClick={() => void runAction('resolve')}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8CEC0] px-3 py-2 text-xs font-semibold text-[#161412] hover:bg-[#FAF7F2] disabled:opacity-60"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Resolve
                    </button>
                  )}
                  {activeSession.status !== 'ai' && (
                    <button
                      type="button"
                      disabled={sending}
                      onClick={() => void runAction('reopen_ai')}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8CEC0] px-3 py-2 text-xs font-semibold text-[#161412] hover:bg-[#FAF7F2] disabled:opacity-60"
                    >
                      <Bot className="h-3.5 w-3.5" />
                      Hand Back to AI
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={sending}
                    onClick={() => void runAction('resend_email')}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8CEC0] px-3 py-2 text-xs font-semibold text-[#161412] hover:bg-[#FAF7F2] disabled:opacity-60"
                  >
                    <Mail className="h-3.5 w-3.5" />
                    Email Alert
                  </button>
                </div>
              </div>

              {/* Transcript Messages */}
              <div className="flex-1 space-y-3 overflow-y-auto bg-[#FAF7F2]/60 p-5">
                {messages.map((m) => {
                  if (m.sender_type === 'system') {
                    return (
                      <div
                        key={m.id}
                        className="mx-auto max-w-lg rounded-lg border border-[#E6DDD0] bg-white px-3 py-1.5 text-center text-[11px] font-medium text-[#5C554D]"
                      >
                        {m.body}
                      </div>
                    );
                  }
                  const isStaff = m.sender_type === 'agent';
                  const isAi = m.sender_type === 'ai';
                  return (
                    <div
                      key={m.id}
                      className={`flex ${isStaff ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-md rounded-xl border px-4 py-2.5 text-xs leading-relaxed ${
                          isStaff
                            ? 'border-[#161412] bg-[#161412] text-white'
                            : isAi
                              ? 'border-[#C59B6D]/60 bg-[#FAF7F2] text-[#161412]'
                              : 'border-[#E6DDD0] bg-white text-[#161412]'
                        }`}
                      >
                        <div className="mb-1 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide opacity-75">
                          {isAi && <Sparkles className="h-3 w-3 text-[#9A6F42]" />}
                          <span>{m.sender_name}</span>
                          <span className="font-mono font-normal">
                            · {String(m.created_at).slice(11, 16)}
                          </span>
                        </div>
                        <p className="whitespace-pre-wrap">{m.body}</p>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Admin Live Reply Composer */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const text = replyText.trim();
                  if (!text || sending) return;
                  setReplyText('');
                  void runAction('reply', {body: text});
                }}
                className="flex gap-2 border-t border-[#E6DDD0] bg-white p-3.5"
              >
                <input
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Write your live reply to the visitor (sending automatically joins the chat)..."
                  className="flex-1 rounded-lg border border-[#D8CEC0] px-3.5 py-2.5 text-xs text-[#161412] focus:border-[#B48453] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={!replyText.trim() || sending}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#B48453] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#9A6F42] disabled:opacity-50"
                >
                  <Send className="h-3.5 w-3.5" />
                  Send Live Reply
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

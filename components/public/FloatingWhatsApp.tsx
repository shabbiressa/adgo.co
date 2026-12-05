'use client';

import React, {useCallback, useEffect, useRef, useState} from 'react';
import {usePathname} from 'next/navigation';
import {AnimatePresence, motion} from 'motion/react';
import {
  Bot,
  Headset,
  Loader2,
  MessageCircle,
  MessageSquareText,
  Send,
  Sparkles,
  UserCheck,
  X,
} from 'lucide-react';

interface ChatMessage {
  id: string;
  session_id: string;
  sender_type: 'visitor' | 'ai' | 'agent' | 'system';
  sender_name: string;
  body: string;
  created_at: string;
}

interface ChatSessionState {
  id: string;
  visitorName?: string | null;
  status: 'ai' | 'waiting_agent' | 'agent_active' | 'resolved' | string;
  assignedAgentName?: string | null;
  emailAlertSent?: boolean;
}

const QUICK_PROMPTS = [
  'What packages and pricing do you offer?',
  'Tell me about your AI Voice Agent',
  'How does onboarding & 50% payment work?',
  'SEO aur Meta Ads services ki details batayen',
];

export function FloatingWhatsApp() {
  const pathname = usePathname();
  const [chatOpen, setChatOpen] = useState(false);
  const [sessionId, setSessionId] = useState<string>('');
  const [visitorToken, setVisitorToken] = useState<string>('');
  const [session, setSession] = useState<ChatSessionState | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [initializing, setInitializing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Live agent escalation form state
  const [showEscalateForm, setShowEscalateForm] = useState(false);
  const [visitorName, setVisitorName] = useState('');
  const [visitorEmail, setVisitorEmail] = useState('');
  const [visitorWhatsapp, setVisitorWhatsapp] = useState('');
  const [escalationReason, setEscalationReason] = useState('');
  const [escalating, setEscalating] = useState(false);

  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const tempIdRef = useRef(0);

  const isPortalRoute = pathname?.startsWith('/admin') || pathname?.startsWith('/client');

  const initSession = useCallback(async () => {
    if (sessionId && visitorToken) return {sid: sessionId, tok: visitorToken};
    setInitializing(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/live-chat/session', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({pageUrl: pathname || '/'}),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not start chat.');
      setSessionId(data.sessionId);
      setVisitorToken(data.visitorToken);
      setSession(data.session);
      setMessages(Array.isArray(data.messages) ? data.messages : []);
      return {sid: data.sessionId as string, tok: data.visitorToken as string};
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to start chat.');
      return null;
    } finally {
      setInitializing(false);
    }
  }, [pathname, sessionId, visitorToken]);

  function toggleChat() {
    const next = !chatOpen;
    setChatOpen(next);
    if (next && !sessionId && !initializing) {
      void initSession();
    }
  }

  useEffect(() => {
    if (!chatOpen) return;
    scrollEndRef.current?.scrollIntoView({behavior: 'smooth'});
  }, [chatOpen, messages.length, showEscalateForm]);

  useEffect(() => {
    if (!sessionId || !visitorToken || isPortalRoute) return;
    const controller = new AbortController();
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let active = true;

    async function connectStream() {
      try {
        const res = await fetch(
          `/api/live-chat/stream?sessionId=${encodeURIComponent(sessionId)}`,
          {
            headers: {'x-visitor-token': visitorToken},
            signal: controller.signal,
            cache: 'no-store',
          }
        );
        if (!res.ok || !res.body) return;

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        while (active) {
          const {value, done} = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, {stream: true});
          const events = buffer.split('\n\n');
          buffer = events.pop() || '';
          for (const evt of events) {
            const line = evt.split('\n').find((l) => l.startsWith('data: '));
            if (!line) continue;
            try {
              const payload = JSON.parse(line.slice(6));
              if (payload.session) setSession(payload.session);
              if (Array.isArray(payload.messages)) setMessages(payload.messages);
            } catch {
              // ignore malformed SSE chunk
            }
          }
        }
      } catch {
        if (active && !controller.signal.aborted) {
          reconnectTimer = setTimeout(() => {
            if (active) void connectStream();
          }, 3000);
        }
      }
    }

    void connectStream();

    return () => {
      active = false;
      controller.abort();
      if (reconnectTimer) clearTimeout(reconnectTimer);
    };
  }, [isPortalRoute, sessionId, visitorToken]);

  async function sendMessage(textOverride?: string) {
    const text = (textOverride ?? input).trim();
    if (!text || sending) return;
    setErrorMsg('');

    let sid = sessionId;
    let tok = visitorToken;
    if (!sid || !tok) {
      const created = await initSession();
      if (!created) return;
      sid = created.sid;
      tok = created.tok;
    }

    if (!textOverride) setInput('');
    tempIdRef.current += 1;
    const optimisticId = `temp_${tempIdRef.current}`;
    setMessages((prev) => [
      ...prev,
      {
        id: optimisticId,
        session_id: sid,
        sender_type: 'visitor',
        sender_name: visitorName || 'You',
        body: text,
        created_at: new Date().toISOString(),
      },
    ]);

    setSending(true);
    try {
      const res = await fetch('/api/live-chat/message', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-visitor-token': tok,
        },
        body: JSON.stringify({
          sessionId: sid,
          message: text,
          pageUrl: pathname || '/',
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Message failed.');
      if (Array.isArray(data.messages)) setMessages(data.messages);
      if (data.status) {
        setSession((prev) => (prev ? {...prev, status: data.status} : prev));
      }
      if (data.handoffSuggested) {
        setEscalationReason(data.handoffReason || text);
        setShowEscalateForm(true);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to send message.');
    } finally {
      setSending(false);
    }
  }

  async function handleEscalate(e: React.FormEvent) {
    e.preventDefault();
    if (escalating) return;
    setErrorMsg('');

    let sid = sessionId;
    let tok = visitorToken;
    if (!sid || !tok) {
      const created = await initSession();
      if (!created) return;
      sid = created.sid;
      tok = created.tok;
    }

    setEscalating(true);
    try {
      const res = await fetch('/api/live-chat/escalate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-visitor-token': tok,
        },
        body: JSON.stringify({
          sessionId: sid,
          visitorName: visitorName.trim(),
          visitorEmail: visitorEmail.trim(),
          visitorWhatsapp: visitorWhatsapp.trim(),
          reason: escalationReason.trim() || 'Requested live ADGO specialist support.',
          pageUrl: pathname || '/',
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not notify live agent.');
      if (data.session) setSession(data.session);
      if (Array.isArray(data.messages)) setMessages(data.messages);
      setShowEscalateForm(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Escalation failed.');
    } finally {
      setEscalating(false);
    }
  }

  if (isPortalRoute) {
    return null;
  }

  const whatsappHref =
    'https://wa.me/923336660781?text=' +
    encodeURIComponent('Hello ADGO Digital, I would like to discuss a digital growth package.');

  const isAgentMode = session?.status === 'agent_active';
  const isWaitingAgent = session?.status === 'waiting_agent';

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end gap-3">
      <AnimatePresence>
        {chatOpen && (
          <motion.div
            initial={{opacity: 0, y: 18, scale: 0.96}}
            animate={{opacity: 1, y: 0, scale: 1}}
            exit={{opacity: 0, y: 14, scale: 0.96}}
            transition={{duration: 0.22, ease: [0.16, 1, 0.3, 1]}}
            className="flex h-[540px] max-h-[80vh] w-[calc(100vw-2.25rem)] flex-col overflow-hidden rounded-2xl border border-[#E6DDD0] bg-white shadow-2xl shadow-[#161412]/25 sm:w-[395px]"
          >
            {/* Chat Header */}
            <div className="flex items-center justify-between border-b border-[#332E27] bg-[#161412] px-4 py-3.5 text-white">
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#C59B6D]/40 bg-[#B48453]/20 text-[#D4AC7D]">
                  {isAgentMode ? (
                    <UserCheck className="h-4 w-4 text-emerald-400" />
                  ) : isWaitingAgent ? (
                    <Headset className="h-4 w-4 text-amber-400" />
                  ) : (
                    <Bot className="h-4 w-4" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="truncate text-sm font-bold tracking-tight">
                    {isAgentMode
                      ? `${session?.assignedAgentName || 'ADGO Specialist'}`
                      : isWaitingAgent
                        ? 'Live Agent Requested'
                        : 'ADGO Chat Assistant'}
                  </div>
                  <div className="truncate text-[11px] text-[#B8AFA3]">
                    {isAgentMode
                      ? 'Live Human Agent Connected'
                      : isWaitingAgent
                        ? 'ADGO team notified via Gmail & Live Desk'
                        : 'Trained on ADGO Services, Pricing & AI'}
                  </div>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                {!isAgentMode && !isWaitingAgent && (
                  <button
                    type="button"
                    onClick={() => setShowEscalateForm((prev) => !prev)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#C59B6D]/45 bg-[#B48453]/20 px-2.5 py-1.5 text-[11px] font-semibold text-[#EAD0AF] transition-colors hover:bg-[#B48453]/35"
                  >
                    <Headset className="h-3.5 w-3.5" />
                    <span>Live Agent</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setChatOpen(false)}
                  aria-label="Close chat assistant"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#B8AFA3] hover:bg-[#2A251F] hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Live Agent Escalation Form Drawer */}
            <AnimatePresence>
              {showEscalateForm && (
                <motion.form
                  initial={{opacity: 0, height: 0}}
                  animate={{opacity: 1, height: 'auto'}}
                  exit={{opacity: 0, height: 0}}
                  onSubmit={handleEscalate}
                  className="overflow-hidden border-b border-[#E6DDD0] bg-[#F7F1E8] px-4 py-3 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#161412]">
                      Connect with a Live ADGO Specialist
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowEscalateForm(false)}
                      className="text-[#6E675F] hover:text-[#161412]"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <p className="mt-1 text-[11px] text-[#5C554D]">
                    Submitting notifies our team via Gmail so a specialist can join this live chat immediately.
                  </p>
                  <div className="mt-2.5 grid gap-2">
                    <input
                      type="text"
                      required
                      value={visitorName}
                      onChange={(e) => setVisitorName(e.target.value)}
                      placeholder="Your Full Name *"
                      className="w-full rounded-lg border border-[#D8CEC0] bg-white px-2.5 py-1.5 text-xs text-[#161412] focus:border-[#B48453] focus:outline-none"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="email"
                        required
                        value={visitorEmail}
                        onChange={(e) => setVisitorEmail(e.target.value)}
                        placeholder="Email *"
                        className="w-full rounded-lg border border-[#D8CEC0] bg-white px-2.5 py-1.5 text-xs text-[#161412] focus:border-[#B48453] focus:outline-none"
                      />
                      <input
                        type="text"
                        value={visitorWhatsapp}
                        onChange={(e) => setVisitorWhatsapp(e.target.value)}
                        placeholder="WhatsApp / Phone"
                        className="w-full rounded-lg border border-[#D8CEC0] bg-white px-2.5 py-1.5 text-xs text-[#161412] focus:border-[#B48453] focus:outline-none"
                      />
                    </div>
                    <input
                      type="text"
                      value={escalationReason}
                      onChange={(e) => setEscalationReason(e.target.value)}
                      placeholder="How can our live agent help you?"
                      className="w-full rounded-lg border border-[#D8CEC0] bg-white px-2.5 py-1.5 text-xs text-[#161412] focus:border-[#B48453] focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={escalating}
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#B48453] px-3 py-2 text-xs font-semibold text-white hover:bg-[#9A6F42] disabled:opacity-60"
                    >
                      {escalating ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          <span>Notifying ADGO Team...</span>
                        </>
                      ) : (
                        <>
                          <Headset className="h-3.5 w-3.5" />
                          <span>Notify Team & Join Live Chat</span>
                        </>
                      )}
                    </button>
                  </div>
                </motion.form>
              )}
            </AnimatePresence>

            {/* Messages Area */}
            <div className="flex-1 space-y-3 overflow-y-auto bg-[#FAF7F2]/80 p-4">
              {initializing && messages.length === 0 ? (
                <div className="flex h-full items-center justify-center text-xs text-[#6E675F]">
                  <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#B48453]" />
                  Loading assistant...
                </div>
              ) : (
                messages.map((m) => {
                  if (m.sender_type === 'system') {
                    return (
                      <div
                        key={m.id}
                        className="mx-auto max-w-[92%] rounded-lg border border-[#E6DDD0] bg-white px-3 py-2 text-center text-[11px] font-medium text-[#5C554D]"
                      >
                        {m.body}
                      </div>
                    );
                  }
                  const isVisitor = m.sender_type === 'visitor';
                  const isHumanAgent = m.sender_type === 'agent';
                  return (
                    <div
                      key={m.id}
                      className={`flex ${isVisitor ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                          isVisitor
                            ? 'rounded-br-sm bg-[#B48453] text-white shadow-sm'
                            : isHumanAgent
                              ? 'rounded-bl-sm border border-emerald-200 bg-emerald-950 text-white'
                              : 'rounded-bl-sm border border-[#E6DDD0] bg-white text-[#231F1B] shadow-sm'
                        }`}
                      >
                        {!isVisitor && (
                          <div
                            className={`mb-1 flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider ${
                              isHumanAgent ? 'text-emerald-300' : 'text-[#9A6F42]'
                            }`}
                          >
                            {isHumanAgent ? (
                              <UserCheck className="h-3 w-3" />
                            ) : (
                              <Sparkles className="h-3 w-3" />
                            )}
                            <span>{m.sender_name}</span>
                          </div>
                        )}
                        <div className="whitespace-pre-wrap">{m.body}</div>
                      </div>
                    </div>
                  );
                })
              )}

              {sending && (
                <div className="flex justify-start">
                  <div className="inline-flex items-center gap-1.5 rounded-2xl border border-[#E6DDD0] bg-white px-3.5 py-2 text-xs text-[#6E675F]">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[#B48453]" />
                    <span>Thinking...</span>
                  </div>
                </div>
              )}

              {messages.length <= 1 && !initializing && !showEscalateForm && (
                <div className="space-y-1.5 pt-2">
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-[#8A8075]">
                    Quick Questions
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {QUICK_PROMPTS.map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => void sendMessage(q)}
                        className="rounded-lg border border-[#E6DDD0] bg-white px-2.5 py-1.5 text-left text-[11px] font-medium text-[#3B3630] transition-colors hover:border-[#B48453] hover:text-[#9A6F42]"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div ref={scrollEndRef} />
            </div>

            {errorMsg && (
              <div className="border-t border-rose-200 bg-rose-50 px-3 py-1.5 text-[11px] font-medium text-rose-700">
                {errorMsg}
              </div>
            )}

            {/* Composer */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void sendMessage();
              }}
              className="flex items-center gap-2 border-t border-[#E6DDD0] bg-white p-3"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={
                  isAgentMode
                    ? `Message ${session?.assignedAgentName || 'Live Agent'}...`
                    : isWaitingAgent
                      ? 'Send details while agent joins...'
                      : 'Ask about SEO, pricing, Voice AI...'
                }
                className="flex-1 rounded-xl border border-[#D8CEC0] px-3 py-2 text-xs text-[#161412] placeholder:text-[#8A8075] focus:border-[#B48453] focus:outline-none"
              />
              <button
                type="submit"
                disabled={!input.trim() || sending}
                aria-label="Send message"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#B48453] text-white transition-colors hover:bg-[#9A6F42] disabled:opacity-50"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Vertical Floating Icon Buttons: Chat Assistant (Top) + WhatsApp (Bottom) */}
      <div className="flex flex-col items-center gap-3">
        <motion.button
          type="button"
          onClick={toggleChat}
          aria-label={chatOpen ? 'Close ADGO Chat Assistant' : 'Open ADGO Chat Assistant'}
          title={
            chatOpen
              ? 'Close Chat Assistant'
              : isAgentMode
                ? 'Live Agent Connected'
                : 'ADGO Chat Assistant'
          }
          initial={{opacity: 0, y: 12}}
          animate={{opacity: 1, y: 0}}
          whileHover={{y: -2, scale: 1.06}}
          whileTap={{scale: 0.95}}
          transition={{duration: 0.2, ease: [0.16, 1, 0.3, 1]}}
          className="inline-flex h-12 w-12 items-center justify-center rounded-full border border-[#C59B6D]/60 bg-[#161412] text-[#D4AC7D] shadow-xl shadow-[#161412]/30 transition-colors hover:bg-[#2A251F] hover:text-white"
        >
          {chatOpen ? (
            <X className="h-5 w-5 shrink-0" />
          ) : isAgentMode ? (
            <UserCheck className="h-5 w-5 shrink-0 text-emerald-400" />
          ) : isWaitingAgent ? (
            <Headset className="h-5 w-5 shrink-0 text-amber-400" />
          ) : (
            <MessageSquareText className="h-5 w-5 shrink-0" />
          )}
        </motion.button>

        <motion.a
          href={whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Chat on WhatsApp with ADGO Digital"
          title="WhatsApp ADGO Digital"
          initial={{opacity: 0, y: 12}}
          animate={{opacity: 1, y: 0}}
          whileHover={{y: -2, scale: 1.06}}
          whileTap={{scale: 0.95}}
          transition={{duration: 0.2, ease: [0.16, 1, 0.3, 1]}}
          className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-emerald-600 text-white shadow-xl shadow-emerald-950/30 transition-colors hover:bg-emerald-700"
        >
          <MessageCircle className="h-6 w-6 shrink-0" />
        </motion.a>
      </div>
    </div>
  );
}

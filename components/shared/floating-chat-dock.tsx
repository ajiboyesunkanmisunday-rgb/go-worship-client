'use client';

import { cn } from '@/lib/utils';
import {
  getInAppConversation,
  getInAppConversations,
  getInAppConversationTargets,
  markInAppReceiptRead,
  sendInAppMessage,
  startInAppConversation,
  type InAppCommunication,
  type InAppConversation,
} from '@/lib/api/auth';
import {
  sendSystemCommunication,
  getSystemCommunicationTargets,
} from '@/lib/api/system';
import { useCommunications } from '@/components/shared/communications-provider';
import { LoadError } from '@/components/shared/load-error';
import { usePathname } from 'next/navigation';
import {
  ArrowLeft,
  Maximize2,
  MessageSquare,
  Minimize2,
  Pencil,
  Send,
  X,
} from 'lucide-react';
import {
  type FormEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';

type Target = { id: string; label: string };

const AVATAR_COLORS = [
  '#1a73e8', '#e53935', '#43a047', '#fb8c00',
  '#8e24aa', '#00897b', '#f06292', '#546e7a',
];

function avatarColor(name: string) {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return AVATAR_COLORS[h % AVATAR_COLORS.length];
}

function initials(name: string) {
  return name.split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() ?? '').join('');
}

function formatTime(iso: string) {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    const now = new Date();
    return d.toDateString() === now.toDateString()
      ? d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      : d.toLocaleDateString([], { month: 'short', day: 'numeric' });
  } catch { return ''; }
}

function Avatar({ name, size = 36 }: { name: string; size?: number }) {
  return (
    <span
      style={{ width: size, height: size, background: avatarColor(name), fontSize: size * 0.38 }}
      className="flex shrink-0 items-center justify-center rounded-full font-semibold text-white"
    >
      {initials(name)}
    </span>
  );
}

function convName(c: InAppConversation) {
  return c.subject?.replace(/^Chat with /i, '') || c.id.slice(0, 8);
}

export function FloatingChatDock() {
  const { summary, refresh } = useCommunications();
  // The platform owner starts chats with churches; everyone else with the people
  // the API lists for them.
  const pathname = usePathname();
  const isSystemPortal = pathname.startsWith('/system');
  // These pages are chat already, and the floating button would cover their Send button.
  const onChatPage = /\/(messages|live-chat)(\/|$)/.test(pathname);
  const [open, setOpen] = useState(false);
  const [large, setLarge] = useState(false);
  const mounted = useRef(true);

  // Conversation state
  const [conversations, setConversations] = useState<InAppConversation[] | null>(null);
  const [conversationsFailed, setConversationsFailed] = useState(false);
  const [selected, setSelected] = useState<string>();
  // `messages` is null when that conversation failed to load.
  const [thread, setThread] = useState<{ conversationId: string; messages: InAppCommunication[] | null }>();
  const current = thread?.conversationId === selected ? thread : undefined;
  const messages = current?.messages;
  const messagesFailed = messages === null;
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState('');
  const [draft, setDraft] = useState('');
  const messagesEnd = useRef<HTMLDivElement>(null);

  // New chat state
  const [view, setView] = useState<'list' | 'picker' | 'firstMessage'>('list');
  const [targets, setTargets] = useState<Target[] | null>(null);
  const [targetsFailed, setTargetsFailed] = useState(false);
  const [pickedTarget, setPickedTarget] = useState<Target | null>(null);
  const [firstMsg, setFirstMsg] = useState('');
  const [composeSending, setComposeSending] = useState(false);
  const [composeError, setComposeError] = useState('');
  const firstMsgRef = useRef<HTMLInputElement>(null);

  // Drag
  const [pos, setPos] = useState({ bottom: 24, right: 24 });
  const [isDragging, setIsDragging] = useState(false);
  const dragRef = useRef<{ startX: number; startY: number; startBottom: number; startRight: number } | null>(null);
  const wasDraggedRef = useRef(false);

  const handlePointerDown = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') return;
    if (target.closest('button')) return;
    if (open && !target.closest('[data-drag-handle]')) return;
    wasDraggedRef.current = false;
    dragRef.current = { startX: e.clientX, startY: e.clientY, startBottom: pos.bottom, startRight: pos.right };
    e.currentTarget.setPointerCapture(e.pointerId);
  }, [open, pos.bottom, pos.right]);

  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    if (!wasDraggedRef.current && Math.abs(dx) <= 4 && Math.abs(dy) <= 4) return;
    wasDraggedRef.current = true;
    setIsDragging(true);
    setPos({
      right: Math.max(8, Math.min(window.innerWidth - 64, dragRef.current.startRight - dx)),
      bottom: Math.max(8, Math.min(window.innerHeight - 64, dragRef.current.startBottom - dy)),
    });
  }, []);

  const handlePointerUp = useCallback(() => { dragRef.current = null; setIsDragging(false); }, []);

  const loadConversations = useCallback(async (autoSelectFirst = false) => {
    try {
      const data = await getInAppConversations();
      if (!mounted.current) return;
      setConversations(data);
      setConversationsFailed(false);
      setSelected((prev) => {
        if (autoSelectFirst && data.length > 0) return data[0].id;
        return data.some((c) => c.id === prev) ? prev : data[0]?.id;
      });
    } catch {
      if (mounted.current) setConversationsFailed(true);
    }
  }, []);

  const loadMessages = useCallback(async (convId: string) => {
    let data: InAppCommunication[];
    try {
      data = await getInAppConversation(convId);
    } catch {
      if (mounted.current) setThread({ conversationId: convId, messages: null });
      return;
    }
    if (!mounted.current) return;
    setThread({ conversationId: convId, messages: data });
    const unread = data.filter((m) => m.receiptId && !m.read);
    if (!unread.length) return;
    try {
      await Promise.all(unread.map((m) => markInAppReceiptRead(m.receiptId!)));
      await refresh();
    } catch (error) {
      // The messages stay unread and are marked again the next time they load.
      console.error('Could not mark chat messages as read', error);
    }
  }, [refresh]);

  const loadTargets = useCallback(async () => {
    try {
      const list = isSystemPortal
        ? ((await getSystemCommunicationTargets()) as Target[])
        : await getInAppConversationTargets('CHAT');
      if (!mounted.current) return;
      setTargets(list.filter((t) => t.id && t.label));
      setTargetsFailed(false);
    } catch {
      if (mounted.current) setTargetsFailed(true);
    }
  }, [isSystemPortal]);

  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);

  useEffect(() => {
    if (!open) return;
    void loadConversations();
    void loadTargets();
  }, [open, loadConversations, loadTargets]);

  useEffect(() => {
    if (selected) void loadMessages(selected);
  }, [selected, loadMessages]);

  useEffect(() => {
    messagesEnd.current?.scrollIntoView({ behavior: 'smooth' });
  }, [thread]);

  useEffect(() => {
    const handler = () => {
      if (!open) return;
      void loadConversations();
      if (selected) void loadMessages(selected);
    };
    window.addEventListener('gw:communication', handler);
    return () => window.removeEventListener('gw:communication', handler);
  }, [open, selected, loadConversations, loadMessages]);

  const handleSend = async (e: FormEvent) => {
    e.preventDefault();
    if (!selected || !draft.trim() || sending) return;
    const text = draft.trim();
    setDraft('');
    setSending(true);
    setSendError('');
    try {
      await sendInAppMessage(selected, { body: text });
      await loadMessages(selected);
    } catch {
      setSendError('Failed to send.');
    } finally {
      setSending(false);
    }
  };

  const handleStartChat = async (e: FormEvent) => {
    e.preventDefault();
    if (!pickedTarget || !firstMsg.trim()) return;
    setComposeSending(true);
    setComposeError('');
    try {
      const subject = `Chat with ${pickedTarget.label}`;
      const body = firstMsg.trim();
      if (isSystemPortal) {
        await sendSystemCommunication({
          type: 'CHAT',
          audienceMode: 'INDIVIDUAL',
          tenantIds: [pickedTarget.id],
          subject,
          body,
        });
      } else {
        await startInAppConversation({ type: 'CHAT', recipientId: pickedTarget.id, subject, body });
      }
      setView('list');
      setPickedTarget(null);
      setFirstMsg('');
      setTimeout(() => void loadConversations(true), 600);
    } catch {
      setComposeError('Could not start. Try again.');
    } finally {
      setComposeSending(false);
    }
  };

  const selectedConv = conversations?.find((c) => c.id === selected);
  const unreadChats = summary.unreadChats;

  if (onChatPage) return null;

  return (
    <div
      style={{ bottom: pos.bottom, right: pos.right }}
      className={cn('fixed z-50 flex flex-col items-end gap-2', isDragging && 'select-none')}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
    >
      {open && (
        <div
          className={cn(
            'flex flex-col overflow-hidden rounded-[16px] border border-[#e0e0e0] bg-white shadow-[0_8px_32px_rgba(0,0,0,0.16)]',
            large ? 'h-[540px] w-[620px] max-w-[calc(100vw-3rem)]' : 'h-[420px] w-[440px] max-w-[calc(100vw-3rem)]',
          )}
        >
          {/* Header */}
          <header
            data-drag-handle
            className={cn(
              'flex shrink-0 items-center justify-between gap-2 border-b border-[#f0f0f0] bg-brand-blue px-3 py-2.5',
              isDragging ? 'cursor-grabbing' : 'cursor-grab',
            )}
          >
            <div className="flex items-center gap-2">
              {(view === 'picker' || view === 'firstMessage') && (
                <button type="button" onClick={() => { setView(view === 'firstMessage' ? 'picker' : 'list'); }} className="text-white/80 hover:text-white">
                  <ArrowLeft className="size-3.5" />
                </button>
              )}
              <p className="pointer-events-none text-[13px] font-semibold text-white">
                {view === 'picker' ? 'New chat' : view === 'firstMessage' && pickedTarget ? pickedTarget.label : 'Chat'}
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              {view === 'list' && (
                <button type="button" title="New chat" onClick={() => setView('picker')} className="rounded p-0.5 text-white/80 hover:text-white">
                  <Pencil className="size-3.5" />
                </button>
              )}
              <button type="button" onClick={() => setLarge((v) => !v)} className="rounded p-0.5 text-white/80 hover:text-white">
                {large ? <Minimize2 className="size-3.5" /> : <Maximize2 className="size-3.5" />}
              </button>
              <button type="button" onClick={() => { setOpen(false); setView('list'); }} className="rounded p-0.5 text-white/80 hover:text-white">
                <X className="size-3.5" />
              </button>
            </div>
          </header>

          {/* Body */}
          <div className="flex flex-1 overflow-hidden">

            {/* Conversation list */}
            <aside className="flex h-full w-[160px] shrink-0 flex-col border-r border-[#f0f0f0] bg-white">
              <div className="flex flex-1 flex-col overflow-y-auto">
                {conversationsFailed ? (
                  <LoadError className="m-2 w-auto px-2" message="Chats could not be loaded." onRetry={() => void loadConversations()} />
                ) : !conversations ? (
                  <p className="p-3 text-center text-[11px] text-brand-gray-400">Loading…</p>
                ) : conversations.length === 0 ? (
                  <div className="flex flex-1 flex-col items-center justify-center gap-2 p-3 text-center">
                    <p className="text-[11px] text-brand-gray-400">No chats yet.</p>
                    <button type="button" onClick={() => setView('picker')} className="text-[11px] text-brand-blue hover:underline">Start one</button>
                  </div>
                ) : (
                  conversations.map((c) => {
                    const name = convName(c);
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => { setSelected(c.id); setView('list'); }}
                        className={cn(
                          'flex w-full items-center gap-2 border-b border-[#f5f5f5] px-2.5 py-2.5 text-left transition-colors',
                          selected === c.id && view === 'list' ? 'bg-brand-blue/10' : 'hover:bg-[#f8f9fc]',
                        )}
                      >
                        <Avatar name={name} size={32} />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between">
                            <span className="truncate text-[12px] font-semibold text-[#111]">{name}</span>
                            {c.unreadCount > 0 && (
                              <span className="ml-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-brand-blue px-1 text-[10px] font-bold text-white">
                                {c.unreadCount > 99 ? '99+' : c.unreadCount}
                              </span>
                            )}
                          </div>
                          <span className="block text-[10px] text-brand-gray-400">{formatTime(c.lastMessageAt)}</span>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </aside>

            {/* Right pane */}
            <div className="flex flex-1 flex-col overflow-hidden bg-[#f7f8fc]">

              {/* Recipient picker */}
              {view === 'picker' && (
                <div className="flex flex-1 flex-col overflow-y-auto bg-white">
                  <p className="px-3 py-2 text-[11px] font-semibold uppercase tracking-wide text-brand-gray-400">
                    {isSystemPortal ? 'Select church' : 'Choose who to message'}
                  </p>
                  {targetsFailed ? (
                    <LoadError className="mx-3 w-auto" message="The list could not be loaded." onRetry={() => void loadTargets()} />
                  ) : !targets ? (
                    <p className="px-3 py-2 text-[12px] text-brand-gray-400">Loading…</p>
                  ) : targets.length === 0 ? (
                    <p className="px-3 py-2 text-[12px] text-brand-gray-400">Nobody is available to chat.</p>
                  ) : (
                    targets.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => { setPickedTarget(t); setFirstMsg(''); setView('firstMessage'); setTimeout(() => firstMsgRef.current?.focus(), 50); }}
                        className="flex items-center gap-2.5 border-b border-[#f5f5f5] px-3 py-2.5 text-left hover:bg-[#f4f6fb]"
                      >
                        <Avatar name={t.label} size={32} />
                        <span className="text-[12px] font-medium text-[#111]">{t.label}</span>
                      </button>
                    ))
                  )}
                </div>
              )}

              {/* First message */}
              {view === 'firstMessage' && pickedTarget && (
                <div className="flex flex-1 flex-col overflow-hidden">
                  <div className="flex flex-1 flex-col items-center justify-center gap-2 px-4 text-center">
                    <Avatar name={pickedTarget.label} size={44} />
                    <p className="mt-1 text-[13px] font-semibold">{pickedTarget.label}</p>
                    <p className="text-[11px] text-brand-gray-400">Send the first message.</p>
                  </div>
                  {composeError && <p className="px-3 pb-1 text-[11px] text-red-500">{composeError}</p>}
                  <form onSubmit={(e) => void handleStartChat(e)} className="flex items-center gap-2 border-t border-[#ebebeb] bg-white p-2">
                    <input
                      ref={firstMsgRef}
                      value={firstMsg}
                      onChange={(e) => setFirstMsg(e.target.value)}
                      placeholder="Type a message…"
                      maxLength={4000}
                      className="flex-1 rounded-full border border-[#e0e0e0] bg-[#f4f6fb] px-3 py-1.5 text-[12px] outline-none focus:border-brand-blue"
                    />
                    <button type="submit" disabled={composeSending || !firstMsg.trim()} className="flex size-7 items-center justify-center rounded-full bg-brand-blue text-white disabled:opacity-40">
                      <Send className="size-3.5" />
                    </button>
                  </form>
                </div>
              )}

              {/* Normal chat */}
              {view === 'list' && (
                <>
                  {!selected ? (
                    <div className="flex flex-1 items-center justify-center text-[12px] text-brand-gray-400">
                      Select a conversation
                    </div>
                  ) : (
                    <>
                      <div className="flex flex-1 flex-col gap-2 overflow-y-auto p-3">
                        {messagesFailed ? (
                          <LoadError message="Messages could not be loaded." onRetry={() => void loadMessages(selected)} />
                        ) : !messages?.length ? (
                          <p className="text-center text-[12px] text-brand-gray-400">
                            {messages ? 'No messages yet.' : 'Loading…'}
                          </p>
                        ) : null}
                        {!messagesFailed && messages?.map((msg) => {
                          const isMe = !msg.receiptId;
                          return (
                            <div key={msg.id} className={cn('flex flex-col gap-0.5', isMe ? 'items-end' : 'items-start')}>
                              {!isMe && <span className="ml-1 text-[10px] text-brand-gray-400">{msg.senderDisplayName}</span>}
                              <div className={cn(
                                'max-w-[85%] rounded-[14px] px-3 py-2 text-[12px] leading-snug',
                                isMe ? 'rounded-br-[3px] bg-brand-blue text-white' : 'rounded-bl-[3px] bg-white text-[#111] shadow-sm',
                              )}>
                                {msg.body}
                              </div>
                              <span className={cn('text-[10px] text-brand-gray-400', isMe ? 'mr-1' : 'ml-1')}>
                                {formatTime(msg.createdAt)}
                              </span>
                            </div>
                          );
                        })}
                        <div ref={messagesEnd} />
                      </div>

                      {sendError && <p className="px-3 pb-1 text-[11px] text-red-500">{sendError}</p>}

                      {!selectedConv?.closed && (
                        <form onSubmit={(e) => void handleSend(e)} className="flex items-center gap-2 border-t border-[#ebebeb] bg-white p-2">
                          <input
                            value={draft}
                            onChange={(e) => setDraft(e.target.value)}
                            placeholder="Type a message…"
                            maxLength={8000}
                            className="flex-1 rounded-full border border-[#e0e0e0] bg-[#f4f6fb] px-3 py-1.5 text-[12px] outline-none focus:border-brand-blue"
                          />
                          <button type="submit" disabled={sending || !draft.trim()} className="flex size-7 items-center justify-center rounded-full bg-brand-blue text-white disabled:opacity-40">
                            <Send className="size-3.5" />
                          </button>
                        </form>
                      )}
                    </>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Launcher */}
      <button
        type="button"
        aria-label={`Open chat${unreadChats > 0 ? `, ${unreadChats} unread` : ''}`}
        aria-expanded={open}
        onClick={() => { if (wasDraggedRef.current) return; setOpen((v) => !v); }}
        className={cn(
          'relative flex size-14 items-center justify-center rounded-full bg-brand-blue text-white shadow-[0_4px_16px_rgba(0,117,255,0.4)] transition-transform',
          isDragging ? 'cursor-grabbing' : 'cursor-grab hover:scale-105 active:scale-95',
        )}
      >
        {open ? <X className="size-5" /> : <MessageSquare className="size-5" />}
        {!open && unreadChats > 0 && (
          <span className="absolute right-0.5 top-0.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
            {unreadChats > 99 ? '99+' : unreadChats}
          </span>
        )}
      </button>
    </div>
  );
}

'use client';

import { useEffect, useRef, useState } from 'react';
import { MessageCircle, Pencil, Send, X } from 'lucide-react';
import {
  getInAppConversations,
  getInAppConversation,
  getInAppConversationTargets,
  startInAppConversation,
  sendInAppMessage,
  markInAppReceiptRead,
  type InAppConversation,
  type InAppCommunication,
} from '@/lib/api/auth';
import { LoadError } from '@/components/shared/load-error';
import { useLoad } from '@/lib/api/use-load';
import { cn } from '@/lib/utils';

type Target = { id: string; label: string; category?: string; organization?: string };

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
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('');
}

function formatTime(iso: string) {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    const now = new Date();
    const isToday = d.toDateString() === now.toDateString();
    return isToday
      ? d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      : d.toLocaleDateString([], { month: 'short', day: 'numeric' });
  } catch {
    return '';
  }
}

function Avatar({ name, size = 40 }: { name: string; size?: number }) {
  return (
    <span
      style={{ width: size, height: size, background: avatarColor(name), fontSize: size * 0.38 }}
      className="flex shrink-0 items-center justify-center rounded-full font-semibold text-white"
    >
      {initials(name)}
    </span>
  );
}

const loadChatTargets = () =>
  getInAppConversationTargets('CHAT').then((list) => list.filter((t) => t.id && t.label));

export default function SystemLiveChatPage() {
  const [conversations, setConversations] = useState<InAppConversation[]>([]);
  const [selected, setSelected] = useState<string | undefined>();
  const [messages, setMessages] = useState<InAppCommunication[]>([]);
  const [loading, setLoading] = useState(true);
  const [listFailed, setListFailed] = useState(false);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [messagesFailed, setMessagesFailed] = useState(false);
  const [reply, setReply] = useState('');
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // New chat
  const [pickingTenant, setPickingTenant] = useState(false);
  const targetList = useLoad(loadChatTargets);
  const [selectedTarget, setSelectedTarget] = useState<Target | null>(null);
  const [firstMessage, setFirstMessage] = useState('');
  const [composeSending, setComposeSending] = useState(false);
  const [composeError, setComposeError] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const loadConversations = (autoSelectId?: string) => {
    setLoading(true);
    setListFailed(false);
    getInAppConversations()
      .then((data) => {
        const chatOnly = data.filter((c) => (c.channel ?? 'CHAT') === 'CHAT');
        setConversations(chatOnly);
        if (autoSelectId && chatOnly.some((c) => c.id === autoSelectId)) {
          setSelected(autoSelectId);
        } else if (!selected && chatOnly.length > 0) {
          setSelected(chatOnly[0].id);
        }
      })
      .catch(() => setListFailed(true))
      .finally(() => setLoading(false));
  };

  const loadMessages = (id: string) => {
    setMessagesLoading(true);
    setMessagesFailed(false);
    getInAppConversation(id)
      .then((msgs) => {
        setMessages(msgs);
        msgs.forEach((m) => {
          if (!m.read && m.receiptId) markInAppReceiptRead(m.receiptId).catch(() => {});
        });
      })
      .catch(() => {
        setMessages([]);
        setMessagesFailed(true);
      })
      .finally(() => setMessagesLoading(false));
  };

  useEffect(() => {
    loadConversations();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (selected) loadMessages(selected);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sending || !selected || !reply.trim()) return;
    setSending(true);
    setSendError('');
    try {
      await sendInAppMessage(selected, { body: reply.trim() });
      setReply('');
      loadMessages(selected);
    } catch {
      setSendError('Failed to send.');
    } finally {
      setSending(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void handleSend(e as unknown as React.FormEvent);
    }
  };

  const openPicker = () => {
    setSelectedTarget(null);
    setFirstMessage('');
    setComposeError('');
    setPickingTenant(true);
  };

  const pickTarget = (t: Target) => {
    setSelectedTarget(t);
    setFirstMessage('');
    setTimeout(() => inputRef.current?.focus(), 50);
  };

  const handleStartChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTarget || !firstMessage.trim()) return;
    setComposeSending(true);
    setComposeError('');
    try {
      const conv = await startInAppConversation({
        type: 'CHAT',
        recipientId: selectedTarget.id,
        body: firstMessage.trim(),
        subject: `Chat with ${selectedTarget.label}`,
      });
      setPickingTenant(false);
      loadConversations(conv.id);
    } catch {
      setComposeError('Could not start conversation. Try again.');
    } finally {
      setComposeSending(false);
    }
  };

  const selectedConv = conversations.find((c) => c.id === selected);
  const convName = (c: InAppConversation) => c.subject?.replace(/^Chat with /i, '') || c.id.slice(0, 8);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-start gap-4">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-[10px] bg-brand-blue/10">
          <MessageCircle className="size-5 text-brand-blue" />
        </span>
        <div>
          <h1 className="text-[26px] font-bold lg:text-[32px]">Live Chat</h1>
          <p className="mt-1 text-[14px] text-brand-gray-500">Chat directly with your tenants.</p>
        </div>
      </div>

      <div className="flex h-[640px] overflow-hidden rounded-[16px] border border-[#ebebeb] bg-white shadow-sm">

        {/* ── Left: conversation list ── */}
        <aside className="flex w-[300px] shrink-0 flex-col border-r border-[#ebebeb]">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3.5 border-b border-[#ebebeb]">
            <span className="text-[16px] font-bold text-[#111]">Messages</span>
            <button
              type="button"
              onClick={openPicker}
              title="New chat"
              className="flex size-8 items-center justify-center rounded-full text-brand-gray-400 transition-colors hover:bg-brand-blue/10 hover:text-brand-blue"
            >
              <Pencil className="size-4" />
            </button>
          </div>

          {/* List */}
          <div className="flex flex-1 flex-col overflow-y-auto">
            {loading ? (
              <div className="flex flex-1 items-center justify-center">
                <span className="text-[13px] text-brand-gray-400">Loading…</span>
              </div>
            ) : listFailed ? (
              <div className="p-4">
                <LoadError message="Conversations could not be loaded." onRetry={() => loadConversations()} />
              </div>
            ) : conversations.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
                <MessageCircle className="size-10 text-brand-gray-300" />
                <p className="text-[14px] font-medium text-[#333]">No conversations yet</p>
                <p className="text-[13px] text-brand-gray-400">Start a chat with one of your tenants.</p>
                <button
                  type="button"
                  onClick={openPicker}
                  className="mt-1 rounded-full bg-brand-blue px-5 py-2 text-[13px] font-semibold text-white hover:opacity-90"
                >
                  New chat
                </button>
              </div>
            ) : (
              conversations.map((conv) => {
                const name = convName(conv);
                return (
                  <button
                    key={conv.id}
                    type="button"
                    onClick={() => { setSelected(conv.id); setPickingTenant(false); }}
                    className={cn(
                      'flex w-full items-center gap-3 border-b border-[#f5f5f5] px-4 py-3 text-left transition-colors',
                      selected === conv.id && !pickingTenant
                        ? 'bg-brand-blue/10'
                        : 'hover:bg-[#f8f9fc]',
                    )}
                  >
                    <Avatar name={name} size={44} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="truncate text-[14px] font-semibold text-[#111]">{name}</span>
                        <span className="shrink-0 text-[11px] text-brand-gray-400">{formatTime(conv.lastMessageAt)}</span>
                      </div>
                      <div className="flex items-center justify-between gap-1 mt-0.5">
                        <span className="truncate text-[12px] text-brand-gray-400">
                          {conv.subject || 'Tap to view'}
                        </span>
                        {conv.unreadCount > 0 && (
                          <span className="ml-1 shrink-0 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-brand-blue px-1.5 text-[10px] font-bold text-white">
                            {conv.unreadCount > 99 ? '99+' : conv.unreadCount}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* ── Right: chat pane ── */}
        <div className="flex flex-1 flex-col min-w-0 bg-[#f7f8fc]">

          {/* New chat: tenant picker */}
          {pickingTenant && (
            <div className="flex flex-1 flex-col overflow-hidden">
              <div className="flex items-center justify-between border-b border-[#ebebeb] bg-white px-5 py-3.5">
                <span className="text-[15px] font-semibold text-[#111]">
                  {selectedTarget ? `Chat with ${selectedTarget.label}` : 'New conversation'}
                </span>
                <button type="button" onClick={() => setPickingTenant(false)} className="text-brand-gray-400 hover:text-black">
                  <X className="size-4" />
                </button>
              </div>

              {!selectedTarget ? (
                <div className="flex flex-1 flex-col overflow-y-auto bg-white">
                  <p className="px-5 py-3 text-[12px] font-semibold uppercase tracking-wide text-brand-gray-400">
                    Select a tenant
                  </p>
                  {targetList.failed ? (
                    <div className="px-5 py-4">
                      <LoadError message="Tenants could not be loaded." onRetry={targetList.reload} />
                    </div>
                  ) : !targetList.data ? (
                    <p className="px-5 py-4 text-[13px] text-brand-gray-400">Loading tenants…</p>
                  ) : targetList.data.length === 0 ? (
                    <p className="px-5 py-4 text-[13px] text-brand-gray-400">No tenants available.</p>
                  ) : (
                    targetList.data.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => pickTarget(t)}
                        className="flex items-center gap-3 border-b border-[#f5f5f5] px-5 py-3 text-left hover:bg-[#f4f6fb]"
                      >
                        <Avatar name={t.label} size={40} />
                        <span className="text-[14px] font-medium text-[#111]">{t.label}</span>
                      </button>
                    ))
                  )}
                </div>
              ) : (
                <div className="flex flex-1 flex-col overflow-hidden bg-[#f7f8fc]">
                  <div className="flex flex-1 flex-col items-center justify-center gap-2 px-8 text-center">
                    <Avatar name={selectedTarget.label} size={56} />
                    <p className="mt-2 text-[15px] font-semibold text-[#111]">{selectedTarget.label}</p>
                    <p className="text-[13px] text-brand-gray-400">Send the first message to start the conversation.</p>
                  </div>
                  <form
                    onSubmit={(e) => void handleStartChat(e)}
                    className="flex items-center gap-2 border-t border-[#ebebeb] bg-white px-4 py-3"
                  >
                    <input
                      ref={inputRef}
                      value={firstMessage}
                      onChange={(e) => setFirstMessage(e.target.value)}
                      placeholder="Type a message…"
                      maxLength={4000}
                      className="flex-1 rounded-full border border-[#e0e0e0] bg-[#f4f6fb] px-4 py-2.5 text-[13px] outline-none focus:border-brand-blue"
                    />
                    <button
                      type="submit"
                      disabled={composeSending || !firstMessage.trim()}
                      className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-blue text-white disabled:opacity-40"
                    >
                      <Send className="size-4" />
                    </button>
                  </form>
                  {composeError && (
                    <p className="bg-white px-5 pb-2 text-[12px] text-red-500">{composeError}</p>
                  )}
                </div>
              )}
            </div>
          )}

          {/* No conversation selected */}
          {!pickingTenant && !selected && (
            <div className="flex flex-1 flex-col items-center justify-center gap-3">
              <MessageCircle className="size-12 text-brand-gray-300" />
              <p className="text-[14px] text-brand-gray-400">Select a conversation or start a new one.</p>
            </div>
          )}

          {/* Active conversation */}
          {!pickingTenant && selected && (
            <>
              {/* Chat header */}
              <div className="flex items-center gap-3 border-b border-[#ebebeb] bg-white px-5 py-3">
                <Avatar name={convName(selectedConv ?? { id: selected, subject: '', closed: false, lastMessageAt: '', unreadCount: 0 })} size={38} />
                <div>
                  <p className="text-[14px] font-semibold text-[#111]">
                    {convName(selectedConv ?? { id: selected, subject: '', closed: false, lastMessageAt: '', unreadCount: 0 })}
                  </p>
                  {selectedConv?.closed && (
                    <p className="text-[11px] text-brand-gray-400">Conversation closed</p>
                  )}
                </div>
              </div>

              {/* Messages */}
              <div className="flex flex-1 flex-col gap-2 overflow-y-auto px-5 py-4">
                {messagesLoading ? (
                  <p className="text-center text-[13px] text-brand-gray-400">Loading…</p>
                ) : messagesFailed ? (
                  <LoadError message="This conversation could not be loaded." onRetry={() => loadMessages(selected)} />
                ) : messages.length === 0 ? (
                  <p className="text-center text-[13px] text-brand-gray-400">No messages yet.</p>
                ) : (
                  messages.map((msg) => {
                    const isMe = !msg.receiptId;
                    return (
                      <div
                        key={msg.id}
                        className={cn('flex flex-col gap-0.5', isMe ? 'items-end' : 'items-start')}
                      >
                        {!isMe && (
                          <span className="ml-1 text-[11px] font-medium text-brand-gray-400">
                            {msg.senderDisplayName}
                          </span>
                        )}
                        <div
                          className={cn(
                            'max-w-[65%] rounded-[18px] px-4 py-2.5 text-[13px] leading-relaxed',
                            isMe
                              ? 'rounded-br-[4px] bg-brand-blue text-white'
                              : 'rounded-bl-[4px] bg-white text-[#111] shadow-sm',
                          )}
                        >
                          {msg.body}
                        </div>
                        <span className={cn('text-[10px] text-brand-gray-400 mt-0.5', isMe ? 'mr-1' : 'ml-1')}>
                          {formatTime(msg.createdAt)}
                        </span>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {sendError && (
                <p className="px-5 pb-1 text-[12px] text-red-500">{sendError}</p>
              )}

              {!selectedConv?.closed && (
                <form
                  onSubmit={(e) => void handleSend(e)}
                  className="flex items-center gap-2 border-t border-[#ebebeb] bg-white px-4 py-3"
                >
                  <input
                    value={reply}
                    onChange={(e) => setReply(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Type a message…"
                    maxLength={8000}
                    className="flex-1 rounded-full border border-[#e0e0e0] bg-[#f4f6fb] px-4 py-2.5 text-[13px] outline-none focus:border-brand-blue"
                  />
                  <button
                    type="submit"
                    disabled={sending || !reply.trim()}
                    className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-blue text-white disabled:opacity-40"
                  >
                    <Send className="size-4" />
                  </button>
                </form>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

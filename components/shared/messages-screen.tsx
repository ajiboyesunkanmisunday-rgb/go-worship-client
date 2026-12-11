'use client';

import { useEffect, useRef, useState } from 'react';
import { Inbox, Pencil, Send, X } from 'lucide-react';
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
import { ChatMessage } from '@/components/shared/chat-message';
import { ChatBackButton, showsBothChatPanes } from '@/components/shared/chat-panes';
import { LoadError } from '@/components/shared/load-error';
import { markReceivedRead } from '@/lib/api/read-receipts';
import { useCommunications } from '@/components/shared/communications-provider';
import { DirectMessages } from '@/components/shared/direct-messages';
import { useStepUp } from '@/components/ministry/use-step-up';
import { inMailbox, type Mailbox } from '@/lib/mailbox';
import { cn } from '@/lib/utils';

type TargetOption = { id: string; label: string; category: string; organization?: string; teamLabel?: string };

const AUDIENCE_LABELS: Record<string, string> = {
  PLATFORM: 'Platform team',
  STAFF: 'Church staff',
  MEMBER: 'Members',
};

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

/** The signed-in account's message conversations: read, reply and start new ones. */
export function MessagesScreen({ description }: { description: string }) {
  const { summary } = useCommunications();
  const { runWithStepUp, stepUpDialog } = useStepUp();
  const [conversations, setConversations] = useState<InAppConversation[]>([]);
  const [mailbox, setMailbox] = useState<Mailbox>('inbox');
  const [audience, setAudience] = useState('');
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

  const [composing, setComposing] = useState(false);
  const [targets, setTargets] = useState<TargetOption[]>([]);
  const [targetsLoading, setTargetsLoading] = useState(false);
  const [targetsFailed, setTargetsFailed] = useState(false);
  const [selectedTarget, setSelectedTarget] = useState<TargetOption | null>(null);
  const [firstMessage, setFirstMessage] = useState('');
  const [firstSubject, setFirstSubject] = useState('');
  const [composeSending, setComposeSending] = useState(false);
  const [composeError, setComposeError] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const loadConversations = (autoSelectId?: string) => {
    setLoading(true);
    setListFailed(false);
    getInAppConversations()
      .then((data) => {
        const filtered = data.filter((c) => (c.channel ?? 'CHAT') === 'MESSAGE');
        setConversations(filtered);
        if (autoSelectId && filtered.some((c) => c.id === autoSelectId)) {
          setSelected(autoSelectId);
        } else if (!selected && showsBothChatPanes()) {
          setSelected(inMailbox(filtered, 'inbox')[0]?.id);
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
        void markReceivedRead(msgs, markInAppReceiptRead).then((marked) => {
          if (!marked) return;
          setConversations((list) => list.map((c) => (c.id === id ? { ...c, unreadCount: 0 } : c)));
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
  }, [summary.unreadMessages]);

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
      await runWithStepUp(
        () => sendInAppMessage(selected, { body: reply.trim() }),
        () => {
          setReply('');
          loadMessages(selected);
        }
      );
    } catch {
      setSendError('Your message was not sent. Try again.');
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

  const openCompose = () => {
    setSelectedTarget(null);
    setFirstMessage('');
    setFirstSubject('');
    setComposeError('');
    setComposing(true);
    loadTargets();
  };

  const loadTargets = () => {
    setTargetsLoading(true);
    setTargetsFailed(false);
    getInAppConversationTargets('MESSAGE')
      .then((data) => setTargets(data))
      .catch(() => setTargetsFailed(true))
      .finally(() => setTargetsLoading(false));
  };

  const handleStartConversation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTarget || !firstMessage.trim()) return;
    setComposeSending(true);
    setComposeError('');
    try {
      await runWithStepUp(
        () =>
          startInAppConversation({
            type: 'MESSAGE',
            recipientId: selectedTarget.id,
            body: firstMessage.trim(),
            subject: firstSubject.trim() || undefined,
          }),
        (sent) => {
          setComposing(false);
          setMailbox('sent');
          setAudience('');
          loadConversations(sent?.conversationId);
        }
      );
    } catch {
      setComposeError('Could not send message. Try again.');
    } finally {
      setComposeSending(false);
    }
  };

  const selectedConv = conversations.find((c) => c.id === selected);
  const visible = inMailbox(conversations, mailbox, audience);
  const audiences = [...new Set(conversations.flatMap((c) => c.contacts?.map((contact) => contact.category) ?? []))]
    .filter((category): category is string => Boolean(category));
  const paneOpen = composing || !!selected;
  const convName = (c: InAppConversation) => c.subject?.replace(/^(Message|Chat) with /i, '') || 'Conversation';

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-start gap-4">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-[10px] bg-brand-blue/10">
          <Inbox className="size-5 text-brand-blue" />
        </span>
        <div>
          <h1 className="text-[26px] font-bold lg:text-[32px]">Messages</h1>
          <p className="mt-1 text-[14px] text-brand-gray-500">{description}</p>
        </div>
      </div>

      <div className="flex h-[640px] overflow-hidden rounded-[16px] border border-[#ebebeb] bg-white shadow-sm">

        {/* Left: conversation list */}
        <aside
          className={cn(
            'flex w-full shrink-0 flex-col md:w-[300px] md:border-r md:border-[#ebebeb]',
            paneOpen && 'hidden md:flex',
          )}
        >
          <div className="flex items-center justify-between px-4 py-3.5 border-b border-[#ebebeb]">
            <span className="text-[16px] font-bold text-[#111]">Messages</span>
            <button
              type="button"
              onClick={openCompose}
              title="New message"
              className="flex size-8 items-center justify-center rounded-full text-brand-gray-400 transition-colors hover:bg-brand-blue/10 hover:text-brand-blue"
            >
              <Pencil className="size-4" />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 border-b border-[#ebebeb] px-4 py-2">
            <div role="group" aria-label="Mailbox" className="flex gap-1">
              {(['inbox', 'sent'] as const).map((box) => (
                <button
                  key={box}
                  type="button"
                  aria-pressed={mailbox === box}
                  onClick={() => { setMailbox(box); setSelected(undefined); }}
                  className={cn(
                    'rounded-full px-3 py-1 text-[12px] font-medium',
                    mailbox === box ? 'bg-brand-blue text-white' : 'text-brand-gray-500 hover:text-black'
                  )}
                >
                  {box === 'inbox' ? 'Inbox' : 'Sent'}
                </button>
              ))}
            </div>
            {audiences.length > 1 && (
              <select
                aria-label="Audience"
                value={audience}
                onChange={(e) => { setAudience(e.target.value); setSelected(undefined); }}
                className="ml-auto h-[28px] rounded-[8px] border border-[#ddd] bg-white px-2 text-[12px]"
              >
                <option value="">Everyone</option>
                {audiences.map((category) => (
                  <option key={category} value={category}>{AUDIENCE_LABELS[category] ?? category}</option>
                ))}
              </select>
            )}
          </div>

          <div className="flex flex-1 flex-col overflow-y-auto">
            {loading ? (
              <div className="flex flex-1 items-center justify-center">
                <span className="text-[13px] text-brand-gray-400">Loading…</span>
              </div>
            ) : listFailed ? (
              <div className="p-4">
                <LoadError message="Messages could not be loaded." onRetry={() => loadConversations()} />
              </div>
            ) : conversations.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
                <Inbox className="size-10 text-brand-gray-300" />
                <p className="text-[14px] font-medium text-[#333]">No messages yet</p>
                <p className="text-[13px] text-brand-gray-400">Messages you send or receive appear here.</p>
                <button
                  type="button"
                  onClick={openCompose}
                  className="mt-1 rounded-full bg-brand-blue px-5 py-2 text-[13px] font-semibold text-white hover:opacity-90"
                >
                  New message
                </button>
              </div>
            ) : visible.length === 0 ? (
              <p className="px-6 py-10 text-center text-[13px] text-brand-gray-400">
                {mailbox === 'sent' ? 'No sent messages here.' : 'No received messages here.'}
              </p>
            ) : (
              visible.map((conv) => {
                const name = convName(conv);
                return (
                  <button
                    key={conv.id}
                    type="button"
                    onClick={() => { setSelected(conv.id); setComposing(false); }}
                    className={cn(
                      'flex w-full items-center gap-3 border-b border-[#f5f5f5] px-4 py-3 text-left transition-colors',
                      selected === conv.id && !composing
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

        {/* Right: message pane */}
        <div className={cn('min-w-0 flex-1 flex-col bg-[#f7f8fc]', paneOpen ? 'flex' : 'hidden md:flex')}>

          {/* Compose new message */}
          {composing && (
            <div className="flex flex-1 flex-col overflow-hidden">
              <div className="flex items-center justify-between border-b border-[#ebebeb] bg-white px-5 py-3.5">
                <span className="text-[15px] font-semibold text-[#111]">
                  {selectedTarget ? `Message to ${selectedTarget.label}` : 'New message'}
                </span>
                <button type="button" onClick={() => setComposing(false)} className="text-brand-gray-400 hover:text-black">
                  <X className="size-4" />
                </button>
              </div>

              {!selectedTarget ? (
                <div className="flex flex-1 flex-col overflow-y-auto bg-white">
                  <p className="px-5 py-3 text-[12px] font-semibold uppercase tracking-wide text-brand-gray-400">
                    Select a recipient
                  </p>
                  {targetsLoading ? (
                    <p className="px-5 py-4 text-[13px] text-brand-gray-400">Loading recipients…</p>
                  ) : targetsFailed ? (
                    <div className="px-5 py-4">
                      <LoadError message="Recipients could not be loaded." onRetry={loadTargets} />
                    </div>
                  ) : targets.length === 0 ? (
                    <p className="px-5 py-4 text-[13px] text-brand-gray-400">No eligible recipients available.</p>
                  ) : (
                    [...new Set(targets.map((t) => t.category))].map((category) => (
                      <div key={category}>
                        <p className="px-5 py-2 text-[11px] font-semibold uppercase tracking-wide text-brand-gray-400 bg-[#fafafa]">{category}</p>
                        {targets.filter((t) => t.category === category).map((t) => (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => { setSelectedTarget(t); setTimeout(() => inputRef.current?.focus(), 50); }}
                            className="flex items-center gap-3 w-full border-b border-[#f5f5f5] px-5 py-3 text-left hover:bg-[#f4f6fb]"
                          >
                            <Avatar name={t.label} size={40} />
                            <div>
                              <p className="text-[14px] font-medium text-[#111]">{t.label}</p>
                              {t.organization && (
                                <p className="text-[12px] text-brand-gray-400">{t.organization}</p>
                              )}
                            </div>
                          </button>
                        ))}
                      </div>
                    ))
                  )}
                </div>
              ) : (
                <div className="flex flex-1 flex-col overflow-hidden bg-[#f7f8fc]">
                  <div className="flex flex-1 flex-col items-center justify-center gap-2 px-8 text-center">
                    <Avatar name={selectedTarget.label} size={56} />
                    <p className="mt-2 text-[15px] font-semibold text-[#111]">{selectedTarget.label}</p>
                    <p className="text-[13px] text-brand-gray-400">Write a subject and message to begin the conversation.</p>
                  </div>
                  <form
                    onSubmit={(e) => void handleStartConversation(e)}
                    className="flex flex-col gap-2 border-t border-[#ebebeb] bg-white px-4 py-3"
                  >
                    <input
                      value={firstSubject}
                      onChange={(e) => setFirstSubject(e.target.value)}
                      placeholder="Subject (optional)"
                      maxLength={120}
                      className="w-full rounded-[8px] border border-[#e0e0e0] bg-[#f4f6fb] px-4 py-2 text-[13px] outline-none focus:border-brand-blue"
                    />
                    <div className="flex items-center gap-2">
                      <input
                        ref={inputRef}
                        value={firstMessage}
                        onChange={(e) => setFirstMessage(e.target.value)}
                        placeholder="Type a message…"
                        maxLength={4000}
                        className="min-w-0 flex-1 rounded-full border border-[#e0e0e0] bg-[#f4f6fb] px-4 py-2.5 text-[13px] outline-none focus:border-brand-blue"
                      />
                      <button
                        type="submit" aria-label="Send message"
                        disabled={composeSending || !firstMessage.trim()}
                        className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-blue text-white disabled:opacity-40"
                      >
                        <Send className="size-4" />
                      </button>
                    </div>
                  </form>
                  {composeError && (
                    <p className="bg-white px-5 pb-2 text-[12px] text-red-500">{composeError}</p>
                  )}
                </div>
              )}
            </div>
          )}

          {/* No conversation selected */}
          {!composing && !selected && (
            <div className="flex flex-1 flex-col items-center justify-center gap-3">
              <Inbox className="size-12 text-brand-gray-300" />
              <p className="text-[14px] text-brand-gray-400">Select a message thread or start a new one.</p>
            </div>
          )}

          {/* Active conversation */}
          {!composing && selected && (
            <>
              <div className="flex items-center gap-3 border-b border-[#ebebeb] bg-white px-3 py-3 md:px-5">
                <ChatBackButton onClick={() => setSelected(undefined)} />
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

              <div className="flex flex-1 flex-col gap-2 overflow-y-auto px-5 py-4">
                {messagesLoading ? (
                  <p className="text-center text-[13px] text-brand-gray-400">Loading…</p>
                ) : messagesFailed ? (
                  <LoadError message="This conversation could not be loaded." onRetry={() => loadMessages(selected)} />
                ) : messages.length === 0 ? (
                  <p className="text-center text-[13px] text-brand-gray-400">No messages yet.</p>
                ) : (
                  messages.map((msg) => (
                    <ChatMessage key={msg.id} message={msg} time={formatTime(msg.createdAt)} />
                  ))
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
                    className="min-w-0 flex-1 rounded-full border border-[#e0e0e0] bg-[#f4f6fb] px-4 py-2.5 text-[13px] outline-none focus:border-brand-blue"
                  />
                  <button
                    type="submit" aria-label="Send message"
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

      <DirectMessages />
      {stepUpDialog}
    </div>
  );
}

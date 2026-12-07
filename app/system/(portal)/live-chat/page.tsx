'use client';

import { useEffect, useRef, useState } from 'react';
import { MessageCircle, Pencil, RefreshCw, Send, X } from 'lucide-react';
import {
  getInAppConversations,
  getInAppConversation,
  sendInAppMessage,
  markInAppReceiptRead,
  type InAppConversation,
  type InAppCommunication,
} from '@/lib/api/auth';
import {
  sendSystemCommunication,
  getSystemCommunicationTargets,
} from '@/lib/api/system';
import { cn } from '@/lib/utils';

type Target = { id: string; label: string };

function formatTime(iso: string) {
  try {
    return new Date(iso).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export default function SystemLiveChatPage() {
  const [conversations, setConversations] = useState<InAppConversation[]>([]);
  const [selected, setSelected] = useState<string | undefined>();
  const [messages, setMessages] = useState<InAppCommunication[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [sendError, setSendError] = useState('');
  const [reply, setReply] = useState('');
  const [sending, setSending] = useState(false);

  // Compose new chat
  const [composing, setComposing] = useState(false);
  const [targets, setTargets] = useState<Target[]>([]);
  const [composeTarget, setComposeTarget] = useState('');
  const [composeSubject, setComposeSubject] = useState('');
  const [composeBody, setComposeBody] = useState('');
  const [composeSending, setComposeSending] = useState(false);
  const [composeError, setComposeError] = useState('');
  const subjectRef = useRef<HTMLInputElement>(null);

  const loadConversations = (autoSelectId?: string) => {
    setLoading(true);
    setLoadError(false);
    getInAppConversations()
      .then((data) => {
        setConversations(data);
        if (autoSelectId && data.some((c) => c.id === autoSelectId)) {
          setSelected(autoSelectId);
        } else if (!selected && data.length > 0) {
          setSelected(data[0].id);
        }
      })
      .catch(() => { setConversations([]); setLoadError(true); })
      .finally(() => setLoading(false));
  };

  const loadMessages = (conversationId: string) => {
    setMessagesLoading(true);
    getInAppConversation(conversationId)
      .then((msgs) => {
        setMessages(msgs);
        msgs.forEach((m) => {
          if (!m.read && m.receiptId) markInAppReceiptRead(m.receiptId).catch(() => {});
        });
      })
      .catch(() => setMessages([]))
      .finally(() => setMessagesLoading(false));
  };

  useEffect(() => {
    loadConversations();
    getSystemCommunicationTargets()
      .then((arr) => setTargets((arr as Target[]).filter((t) => t.id && t.label)))
      .catch(() => {});
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (selected) loadMessages(selected);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || !reply.trim()) return;
    setSending(true);
    setSendError('');
    try {
      await sendInAppMessage(selected, { body: reply.trim() });
      setReply('');
      loadMessages(selected);
    } catch {
      setSendError('Failed to send. Please try again.');
    } finally {
      setSending(false);
    }
  };

  const openCompose = () => {
    setComposeTarget(targets[0]?.id ?? '');
    setComposeSubject('');
    setComposeBody('');
    setComposeError('');
    setComposing(true);
    setTimeout(() => subjectRef.current?.focus(), 50);
  };

  const handleCompose = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!composeTarget || !composeSubject.trim() || !composeBody.trim()) {
      setComposeError('All fields are required.');
      return;
    }
    setComposeSending(true);
    setComposeError('');
    try {
      await sendSystemCommunication({
        type: 'CHAT',
        audienceMode: 'INDIVIDUAL',
        tenantIds: [composeTarget],
        subject: composeSubject.trim(),
        body: composeBody.trim(),
      });
      setComposing(false);
      // Reload and auto-select the newest conversation
      setLoading(true);
      setTimeout(() => {
        getInAppConversations()
          .then((data) => {
            setConversations(data);
            if (data.length > 0) setSelected(data[0].id);
          })
          .catch(() => {})
          .finally(() => setLoading(false));
      }, 600);
    } catch {
      setComposeError('Failed to start conversation. Please try again.');
    } finally {
      setComposeSending(false);
    }
  };

  const selectedConv = conversations.find((c) => c.id === selected);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-start gap-4">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-[10px] bg-[#e9f0ff]">
          <MessageCircle className="size-5 text-brand-blue" />
        </span>
        <div>
          <h1 className="text-[26px] font-bold lg:text-[32px]">Live Chat</h1>
          <p className="mt-1 text-[14px] text-brand-gray-500">
            Manage live conversations with tenants and users.
          </p>
        </div>
      </div>

      <div className="flex h-[600px] overflow-hidden rounded-[14px] bg-white">
        {/* Conversation list */}
        <aside className="flex w-[220px] shrink-0 flex-col border-r border-[#f0f0f0]">
          <div className="flex items-center justify-between border-b border-[#f0f0f0] px-4 py-3">
            <p className="text-[13px] font-semibold">Conversations</p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={openCompose}
                title="New chat"
                className="text-brand-gray-400 hover:text-brand-blue"
              >
                <Pencil className="size-3.5" />
              </button>
              <button
                type="button"
                onClick={() => loadConversations()}
                title="Refresh"
                className="text-brand-gray-400 hover:text-black"
              >
                <RefreshCw className="size-3.5" />
              </button>
            </div>
          </div>

          <div className="flex flex-1 flex-col overflow-y-auto">
            {loading ? (
              <p className="p-4 text-[12px] text-brand-gray-400">Loading…</p>
            ) : loadError ? (
              <p className="p-4 text-[12px] text-brand-gray-400">Could not load. Tap refresh.</p>
            ) : conversations.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-2 p-4 text-center">
                <p className="text-[12px] text-brand-gray-400">No conversations yet.</p>
                <button
                  type="button"
                  onClick={openCompose}
                  className="text-[12px] text-brand-blue hover:underline"
                >
                  Start one
                </button>
              </div>
            ) : (
              conversations.map((conv) => (
                <button
                  key={conv.id}
                  type="button"
                  onClick={() => setSelected(conv.id)}
                  className={cn(
                    'flex flex-col items-start gap-0.5 border-b border-[#f5f5f5] px-4 py-3 text-left transition-colors',
                    selected === conv.id
                      ? 'bg-[#e9f0ff]'
                      : 'hover:bg-[#f8f9fc]',
                  )}
                >
                  <span className="flex w-full items-center justify-between">
                    <span className="truncate text-[13px] font-medium text-[#1a1a1a]">
                      {conv.subject || conv.id.slice(0, 8)}
                    </span>
                    {conv.unreadCount > 0 && (
                      <span className="ml-1 shrink-0 rounded-full bg-brand-blue px-1.5 py-0.5 text-[10px] font-bold text-white">
                        {conv.unreadCount}
                      </span>
                    )}
                  </span>
                  <span className="text-[11px] text-brand-gray-400">
                    {formatTime(conv.lastMessageAt)}
                  </span>
                </button>
              ))
            )}
          </div>
        </aside>

        {/* Right pane — compose modal or message thread */}
        <div className="flex flex-1 flex-col min-w-0 relative">
          {composing ? (
            <div className="flex flex-1 flex-col">
              <div className="flex items-center justify-between border-b border-[#f0f0f0] px-5 py-3">
                <p className="text-[14px] font-semibold text-[#1a1a1a]">New conversation</p>
                <button
                  type="button"
                  onClick={() => setComposing(false)}
                  className="text-brand-gray-400 hover:text-black"
                >
                  <X className="size-4" />
                </button>
              </div>

              <form
                onSubmit={(e) => void handleCompose(e)}
                className="flex flex-1 flex-col gap-4 overflow-y-auto px-5 py-4"
              >
                <div className="flex flex-col gap-1.5">
                  <label className="text-[12px] font-medium text-[#555]">
                    Recipient <span className="text-[#eb0000]">*</span>
                  </label>
                  {targets.length === 0 ? (
                    <p className="text-[12px] text-brand-gray-400">No tenants available.</p>
                  ) : (
                    <select
                      value={composeTarget}
                      onChange={(e) => setComposeTarget(e.target.value)}
                      required
                      className="h-[38px] rounded-[8px] border border-[#ddd] bg-white px-3 text-[13px] outline-none focus:border-brand-blue"
                    >
                      {targets.map((t) => (
                        <option key={t.id} value={t.id}>{t.label}</option>
                      ))}
                    </select>
                  )}
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[12px] font-medium text-[#555]">
                    Subject <span className="text-[#eb0000]">*</span>
                  </label>
                  <input
                    ref={subjectRef}
                    value={composeSubject}
                    onChange={(e) => setComposeSubject(e.target.value)}
                    required
                    maxLength={200}
                    placeholder="e.g. Account review"
                    className="h-[38px] rounded-[8px] border border-[#ddd] px-3 text-[13px] outline-none focus:border-brand-blue"
                  />
                </div>

                <div className="flex flex-1 flex-col gap-1.5">
                  <label className="text-[12px] font-medium text-[#555]">
                    Message <span className="text-[#eb0000]">*</span>
                  </label>
                  <textarea
                    value={composeBody}
                    onChange={(e) => setComposeBody(e.target.value)}
                    required
                    maxLength={4000}
                    placeholder="Write your opening message…"
                    className="flex-1 resize-none rounded-[8px] border border-[#ddd] px-3 py-2 text-[13px] outline-none focus:border-brand-blue"
                    rows={5}
                  />
                </div>

                {composeError && (
                  <p className="text-[12px] text-red-500">{composeError}</p>
                )}

                <button
                  type="submit"
                  disabled={composeSending || !composeTarget || !composeSubject.trim() || !composeBody.trim()}
                  className="flex h-[40px] items-center justify-center gap-2 rounded-[8px] bg-brand-blue text-[13px] font-medium text-white disabled:opacity-50"
                >
                  <Send className="size-3.5" />
                  {composeSending ? 'Starting…' : 'Start conversation'}
                </button>
              </form>
            </div>
          ) : !selected ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-3">
              <p className="text-[13px] text-brand-gray-400">Select a conversation or start a new one.</p>
              <button
                type="button"
                onClick={openCompose}
                className="flex items-center gap-1.5 rounded-[8px] bg-brand-blue px-4 py-2 text-[13px] font-medium text-white hover:opacity-90"
              >
                <Pencil className="size-3.5" />
                New chat
              </button>
            </div>
          ) : (
            <>
              <div className="border-b border-[#f0f0f0] px-5 py-3">
                <p className="text-[14px] font-semibold text-[#1a1a1a]">
                  {selectedConv?.subject || 'Conversation'}
                </p>
                {selectedConv?.closed && (
                  <span className="text-[11px] text-brand-gray-400">Closed</span>
                )}
              </div>

              <div className="flex-1 overflow-y-auto px-5 py-4">
                {messagesLoading ? (
                  <p className="text-center text-[13px] text-brand-gray-400">Loading…</p>
                ) : messages.length === 0 ? (
                  <p className="text-center text-[13px] text-brand-gray-400">No messages yet.</p>
                ) : (
                  <div className="flex flex-col gap-3">
                    {messages.map((msg) => (
                      <div key={msg.id} className="flex flex-col gap-0.5">
                        <p className="text-[11px] font-medium text-brand-gray-400">
                          {msg.senderDisplayName} · {formatTime(msg.createdAt)}
                        </p>
                        <div className="max-w-[80%] rounded-[10px] bg-[#f4f6fb] px-3 py-2">
                          <p className="text-[13px] text-[#1a1a1a]">{msg.body}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {sendError && (
                <p className="px-5 pb-1 text-[12px] text-red-500">{sendError}</p>
              )}
              {!selectedConv?.closed && (
                <form
                  onSubmit={(e) => void handleSend(e)}
                  className="flex items-center gap-2 border-t border-[#f0f0f0] px-4 py-3"
                >
                  <input
                    value={reply}
                    onChange={(e) => setReply(e.target.value)}
                    placeholder="Type a message…"
                    className="flex-1 rounded-[8px] border border-[#e5e5e5] px-3 py-2 text-[13px] outline-none focus:border-brand-blue"
                  />
                  <button
                    type="submit"
                    disabled={sending || !reply.trim()}
                    className="flex size-9 shrink-0 items-center justify-center rounded-[8px] bg-brand-blue text-white disabled:opacity-50"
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

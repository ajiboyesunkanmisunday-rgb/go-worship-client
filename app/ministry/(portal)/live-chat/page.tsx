'use client';

import { useEffect, useState } from 'react';
import { MessageCircle, Send } from 'lucide-react';
import {
  getInAppConversations,
  getInAppConversation,
  sendInAppMessage,
  type InAppConversation,
  type InAppCommunication,
} from '@/lib/api/auth';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

function formatDate(iso: string) {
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

export default function MinistryLiveChatPage() {
  const [conversations, setConversations] = useState<InAppConversation[]>([]);
  const [selected, setSelected] = useState<InAppConversation | null>(null);
  const [messages, setMessages] = useState<InAppCommunication[]>([]);
  const [body, setBody] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  const loadConversations = () => {
    getInAppConversations()
      .then((data) => setConversations(data))
      .catch(() => setConversations([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => { loadConversations(); }, []);

  const selectConversation = (conv: InAppConversation) => {
    setSelected(conv);
    setMessages([]);
    getInAppConversation(conv.id)
      .then((msgs) => setMessages(msgs))
      .catch(() => setMessages([]));
  };

  const handleSend = () => {
    if (!selected || !body.trim()) return;
    setSending(true);
    sendInAppMessage(selected.id, { body: body.trim() })
      .then((msg) => {
        setMessages((prev) => [...prev, msg]);
        setBody('');
      })
      .catch(() => toast.error('Could not send message.'))
      .finally(() => setSending(false));
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-start gap-4">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-[10px] bg-[#e9f0ff]">
          <MessageCircle className="size-5 text-brand-blue" />
        </span>
        <div>
          <h1 className="text-[26px] font-bold lg:text-[32px]">Live Chat</h1>
          <p className="mt-1 text-[14px] text-brand-gray-500">
            Conversations between your organisation and members.
          </p>
        </div>
      </div>

      <div className="flex h-[600px] overflow-hidden rounded-[14px] bg-white">
        {/* Conversation list */}
        <div className="w-[260px] shrink-0 overflow-y-auto border-r border-[#f0f0f0]">
          {loading ? (
            <p className="p-4 text-center text-[13px] text-brand-gray-400">Loading…</p>
          ) : conversations.length === 0 ? (
            <p className="p-4 text-center text-[13px] text-brand-gray-400">No conversations yet.</p>
          ) : (
            conversations.map((conv) => (
              <button
                key={conv.id}
                type="button"
                onClick={() => selectConversation(conv)}
                className={cn(
                  'flex w-full flex-col gap-0.5 border-b border-[#f5f5f5] px-4 py-3 text-left transition-colors hover:bg-[#f8f9ff]',
                  selected?.id === conv.id && 'bg-[#eef1ff]',
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-[13px] font-medium text-[#1a1a1a]">
                    {conv.subject || conv.id.slice(0, 8)}
                  </p>
                  {conv.unreadCount > 0 && (
                    <span className="shrink-0 rounded-full bg-brand-blue px-1.5 py-0.5 text-[10px] font-semibold text-white">
                      {conv.unreadCount}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-brand-gray-400">
                  {conv.type?.replace(/_/g, ' ')} · {formatDate(conv.lastMessageAt)}
                </p>
                {conv.closed && (
                  <span className="w-fit rounded-full bg-[#f5f5f5] px-2 py-0.5 text-[10px] text-brand-gray-500">
                    Closed
                  </span>
                )}
              </button>
            ))
          )}
        </div>

        {/* Message thread */}
        <div className="flex flex-1 flex-col">
          {!selected ? (
            <div className="flex flex-1 items-center justify-center text-[14px] text-brand-gray-400">
              Select a conversation
            </div>
          ) : (
            <>
              <div className="border-b border-[#f0f0f0] px-5 py-3">
                <p className="text-[14px] font-semibold">{selected.subject || 'Conversation'}</p>
                <p className="text-[12px] text-brand-gray-400">
                  {selected.type?.replace(/_/g, ' ')}
                </p>
              </div>

              <div className="flex flex-1 flex-col gap-3 overflow-y-auto p-5">
                {messages.length === 0 ? (
                  <p className="text-center text-[13px] text-brand-gray-400">No messages yet.</p>
                ) : (
                  messages.map((msg) => (
                    <div key={msg.id} className="flex flex-col gap-0.5">
                      <p className="text-[11px] text-brand-gray-400">
                        {msg.senderDisplayName} · {formatDate(msg.createdAt)}
                      </p>
                      <div className="max-w-[80%] rounded-[10px] bg-[#f4f4f4] px-4 py-2.5 text-[13px] text-[#333]">
                        {msg.body}
                      </div>
                    </div>
                  ))
                )}
              </div>

              {!selected.closed && (
                <div className="flex items-center gap-2 border-t border-[#f0f0f0] px-4 py-3">
                  <input
                    type="text"
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); } }}
                    placeholder="Type a message…"
                    className="flex-1 rounded-[8px] border border-[#e5e5e5] px-3 py-2 text-[13px] outline-none focus:border-brand-blue"
                  />
                  <button
                    type="button"
                    onClick={handleSend}
                    disabled={sending || !body.trim()}
                    className="flex size-9 items-center justify-center rounded-[8px] bg-brand-blue text-white transition-opacity disabled:opacity-50"
                  >
                    <Send className="size-4" />
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

'use client';

import { cn } from '@/lib/utils';
import {
  getInAppConversation,
  getInAppConversations,
  markInAppReceiptRead,
  sendInAppMessage,
  type InAppCommunication,
  type InAppConversation,
} from '@/lib/api/auth';
import {
  sendSystemCommunication,
  getSystemCommunicationTargets,
} from '@/lib/api/system';
import { useCommunications } from '@/components/shared/communications-provider';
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

function formatTime(iso: string) {
  try {
    return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

function ConversationList({
  conversations,
  selected,
  onSelect,
  onCompose,
}: {
  conversations: InAppConversation[];
  selected: string | undefined;
  onSelect: (id: string) => void;
  onCompose: () => void;
}) {
  return (
    <aside className="flex h-full w-[160px] shrink-0 flex-col border-r border-[#f0f0f0]">
      <div className="flex items-center justify-between px-3 py-2">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-brand-gray-400">
          Conversations
        </p>
        <button
          type="button"
          onClick={onCompose}
          title="New chat"
          className="text-brand-gray-400 transition-colors hover:text-brand-blue"
        >
          <Pencil className="size-3" />
        </button>
      </div>
      <div className="flex flex-1 flex-col gap-0.5 overflow-y-auto px-2">
        {conversations.length === 0 && (
          <div className="flex flex-col gap-1 px-1 py-2">
            <p className="text-[12px] text-brand-gray-400">No conversations yet.</p>
            <button
              type="button"
              onClick={onCompose}
              className="text-left text-[11px] text-brand-blue hover:underline"
            >
              Start one
            </button>
          </div>
        )}
        {conversations.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => onSelect(c.id)}
            className={cn(
              'flex w-full items-center justify-between gap-1 rounded-[6px] px-2 py-2 text-left text-[12px] transition-colors',
              selected === c.id
                ? 'bg-brand-blue text-white'
                : 'text-[#333] hover:bg-brand-blue/5',
            )}
          >
            <span className="truncate">{c.subject || 'Conversation'}</span>
            {c.unreadCount > 0 && (
              <span
                className={cn(
                  'flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 text-[10px] font-bold',
                  selected === c.id
                    ? 'bg-white text-brand-blue'
                    : 'bg-brand-blue text-white',
                )}
              >
                {c.unreadCount > 99 ? '99+' : c.unreadCount}
              </span>
            )}
          </button>
        ))}
      </div>
    </aside>
  );
}

function ComposePane({
  targets,
  onBack,
  onDone,
}: {
  targets: Target[];
  onBack: () => void;
  onDone: (newConvId?: string) => void;
}) {
  const [target, setTarget] = useState(targets[0]?.id ?? '');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!target || !subject.trim() || !body.trim()) {
      setError('All fields are required.');
      return;
    }
    setSending(true);
    setError('');
    try {
      await sendSystemCommunication({
        type: 'CHAT',
        audienceMode: 'INDIVIDUAL',
        tenantIds: [target],
        subject: subject.trim(),
        body: body.trim(),
      });
      onDone();
    } catch {
      setError('Failed to start conversation. Please try again.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      <div className="flex items-center gap-2 border-b border-[#f0f0f0] px-3 py-2">
        <button
          type="button"
          onClick={onBack}
          className="text-brand-gray-400 hover:text-black"
          aria-label="Back"
        >
          <ArrowLeft className="size-3.5" />
        </button>
        <p className="text-[12px] font-semibold text-[#1a1a1a]">New conversation</p>
      </div>

      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="flex flex-1 flex-col gap-3 overflow-y-auto p-3"
      >
        <div className="flex flex-col gap-1">
          <label className="text-[11px] font-medium text-[#555]">Recipient</label>
          {targets.length === 0 ? (
            <p className="text-[11px] text-brand-gray-400">No tenants.</p>
          ) : (
            <select
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              required
              className="h-[32px] rounded-[6px] border border-[#ddd] bg-white px-2 text-[11px] outline-none focus:border-brand-blue"
            >
              {targets.map((t) => (
                <option key={t.id} value={t.id}>{t.label}</option>
              ))}
            </select>
          )}
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-[11px] font-medium text-[#555]">Subject</label>
          <input
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            required
            maxLength={200}
            placeholder="Subject…"
            className="h-[32px] rounded-[6px] border border-[#ddd] px-2 text-[11px] outline-none focus:border-brand-blue"
          />
        </div>

        <div className="flex flex-1 flex-col gap-1">
          <label className="text-[11px] font-medium text-[#555]">Message</label>
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            required
            maxLength={4000}
            placeholder="Opening message…"
            rows={4}
            className="flex-1 resize-none rounded-[6px] border border-[#ddd] px-2 py-1.5 text-[11px] outline-none focus:border-brand-blue"
          />
        </div>

        {error && <p className="text-[11px] text-red-500">{error}</p>}

        <button
          type="submit"
          disabled={sending || !target || !subject.trim() || !body.trim()}
          className="flex h-[32px] items-center justify-center gap-1.5 rounded-[6px] bg-brand-blue text-[11px] font-medium text-white disabled:opacity-50"
        >
          <Send className="size-3" />
          {sending ? 'Starting…' : 'Start conversation'}
        </button>
      </form>
    </div>
  );
}

function MessageThread({
  messages,
  conversation,
  onSend,
  sending,
  error,
}: {
  messages: InAppCommunication[];
  conversation: InAppConversation | undefined;
  onSend: (body: string) => Promise<void>;
  sending: boolean;
  error: string;
}) {
  const [draft, setDraft] = useState('');
  const bottom = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!draft.trim() || sending) return;
    const text = draft.trim();
    setDraft('');
    await onSend(text);
  };

  if (!conversation) {
    return (
      <div className="flex flex-1 items-center justify-center text-[13px] text-brand-gray-400">
        Select a conversation
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      <div className="flex flex-1 flex-col gap-2 overflow-y-auto p-3">
        {messages.length === 0 && (
          <p className="text-center text-[12px] text-brand-gray-400">
            No messages yet.
          </p>
        )}
        {messages.map((msg) => (
          <div key={msg.id} className="flex flex-col gap-0.5">
            <p className="text-[11px] font-semibold text-brand-gray-500">
              {msg.senderDisplayName}
            </p>
            <div className="max-w-[90%] rounded-[8px] bg-[#f1f4ff] px-3 py-2 text-[12px] leading-snug text-[#1a1a1a]">
              {msg.body}
            </div>
            <p className="text-[10px] text-brand-gray-400">
              {formatTime(msg.createdAt)}
            </p>
          </div>
        ))}
        <div ref={bottom} />
      </div>

      {error && (
        <p className="px-3 pb-1 text-[11px] text-red-500">{error}</p>
      )}

      {conversation.closed ? (
        <p className="px-3 py-2 text-center text-[12px] text-brand-gray-400">
          This conversation is closed.
        </p>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="flex items-center gap-2 border-t border-[#f0f0f0] p-2"
        >
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Type a message…"
            maxLength={8000}
            className="flex-1 rounded-[6px] border border-[#e0e0e0] px-2 py-1.5 text-[12px] outline-none focus:border-brand-blue"
          />
          <button
            type="submit"
            disabled={sending || !draft.trim()}
            className="flex size-7 items-center justify-center rounded-full bg-brand-blue text-white transition-opacity disabled:opacity-40"
            aria-label="Send"
          >
            <Send className="size-3.5" />
          </button>
        </form>
      )}
    </div>
  );
}

export function FloatingChatDock() {
  const { summary, refresh } = useCommunications();
  const [open, setOpen] = useState(false);
  const [large, setLarge] = useState(false);
  const [composing, setComposing] = useState(false);
  const [targets, setTargets] = useState<Target[]>([]);
  const [conversations, setConversations] = useState<InAppConversation[]>([]);
  const [selected, setSelected] = useState<string>();
  const [messages, setMessages] = useState<InAppCommunication[]>([]);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const mounted = useRef(true);

  // Drag state
  const [pos, setPos] = useState({ bottom: 24, right: 24 });
  const [isDragging, setIsDragging] = useState(false);
  const dragRef = useRef<{
    startX: number;
    startY: number;
    startBottom: number;
    startRight: number;
  } | null>(null);
  const wasDraggedRef = useRef(false);

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') return;
      if (target.closest('button')) return;
      if (open && !target.closest('[data-drag-handle]')) return;

      wasDraggedRef.current = false;
      dragRef.current = {
        startX: e.clientX,
        startY: e.clientY,
        startBottom: pos.bottom,
        startRight: pos.right,
      };
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    [open, pos.bottom, pos.right],
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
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
    },
    [],
  );

  const handlePointerUp = useCallback(() => {
    dragRef.current = null;
    setIsDragging(false);
  }, []);

  const loadConversations = useCallback(async (autoSelectFirst = false) => {
    try {
      const data = await getInAppConversations();
      if (!mounted.current) return;
      setConversations(data);
      setSelected((prev) => {
        if (autoSelectFirst && data.length > 0) return data[0].id;
        return data.some((c) => c.id === prev) ? prev : data[0]?.id;
      });
    } catch {
      // Keep existing state
    }
  }, []);

  const loadMessages = useCallback(async (convId: string) => {
    try {
      const data = await getInAppConversation(convId);
      if (!mounted.current) return;
      setMessages(data);
      const unread = data.filter((m) => m.receiptId && !m.read);
      if (unread.length) {
        await Promise.all(unread.map((m) => markInAppReceiptRead(m.receiptId!)));
        await refresh();
      }
    } catch {
      // Keep existing state
    }
  }, [refresh]);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  useEffect(() => {
    if (!open) return;
    void loadConversations();
    getSystemCommunicationTargets()
      .then((arr) => setTargets((arr as Target[]).filter((t) => t.id && t.label)))
      .catch(() => {});
  }, [open, loadConversations]);

  useEffect(() => {
    if (!selected) return;
    setMessages([]);
    void loadMessages(selected);
  }, [selected, loadMessages]);

  useEffect(() => {
    const handler = () => {
      if (!open) return;
      void loadConversations();
      if (selected) void loadMessages(selected);
    };
    window.addEventListener('gw:communication', handler);
    return () => window.removeEventListener('gw:communication', handler);
  }, [open, selected, loadConversations, loadMessages]);

  const handleSend = async (body: string) => {
    if (!selected) return;
    setSending(true);
    setError('');
    try {
      await sendInAppMessage(selected, { body });
      await loadMessages(selected);
    } catch {
      setError('Failed to send message.');
    } finally {
      setSending(false);
    }
  };

  const handleComposeDone = () => {
    setComposing(false);
    setTimeout(() => void loadConversations(true), 600);
  };

  const unreadChats = summary.unreadChats;
  const selectedConv = conversations.find((c) => c.id === selected);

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
            'flex flex-col overflow-hidden rounded-[16px] border border-[#e8e8e8] bg-white shadow-[0_8px_32px_rgba(0,0,0,0.14)]',
            large
              ? 'h-[520px] w-[600px] max-w-[calc(100vw-3rem)]'
              : 'h-[380px] w-[420px] max-w-[calc(100vw-3rem)]',
          )}
        >
          {/* Header — drag handle when open */}
          <header
            data-drag-handle
            className={cn(
              'flex items-center justify-between gap-2 border-b border-[#f0f0f0] bg-brand-blue px-3 py-2.5',
              isDragging ? 'cursor-grabbing' : 'cursor-grab',
            )}
          >
            <p className="pointer-events-none text-[13px] font-semibold text-white">Chat</p>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-label={large ? 'Collapse' : 'Expand'}
                onClick={() => setLarge((v) => !v)}
                className="rounded p-0.5 text-white/80 transition-colors hover:text-white"
              >
                {large ? (
                  <Minimize2 className="size-3.5" />
                ) : (
                  <Maximize2 className="size-3.5" />
                )}
              </button>
              <button
                type="button"
                aria-label="Close chat"
                onClick={() => { setOpen(false); setComposing(false); }}
                className="rounded p-0.5 text-white/80 transition-colors hover:text-white"
              >
                <X className="size-3.5" />
              </button>
            </div>
          </header>

          {/* Body */}
          <div className="flex flex-1 overflow-hidden">
            <ConversationList
              conversations={conversations}
              selected={composing ? undefined : selected}
              onSelect={(id) => { setSelected(id); setComposing(false); }}
              onCompose={() => setComposing(true)}
            />
            {composing ? (
              <ComposePane
                targets={targets}
                onBack={() => setComposing(false)}
                onDone={handleComposeDone}
              />
            ) : (
              <MessageThread
                messages={messages}
                conversation={selectedConv}
                onSend={handleSend}
                sending={sending}
                error={error}
              />
            )}
          </div>
        </div>
      )}

      {/* Launcher button */}
      <button
        type="button"
        aria-label={`Open chat${unreadChats > 0 ? `, ${unreadChats} unread` : ''}`}
        aria-expanded={open}
        onClick={() => {
          if (wasDraggedRef.current) return;
          setOpen((v) => !v);
        }}
        className={cn(
          'relative flex size-14 items-center justify-center rounded-full bg-brand-blue text-white shadow-[0_4px_16px_rgba(0,117,255,0.4)] transition-transform',
          isDragging ? 'cursor-grabbing' : 'cursor-grab hover:scale-105 active:scale-95',
        )}
      >
        {open ? (
          <X className="size-5" />
        ) : (
          <MessageSquare className="size-5" />
        )}
        {!open && unreadChats > 0 && (
          <span className="absolute right-0.5 top-0.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
            {unreadChats > 99 ? '99+' : unreadChats}
          </span>
        )}
      </button>
    </div>
  );
}

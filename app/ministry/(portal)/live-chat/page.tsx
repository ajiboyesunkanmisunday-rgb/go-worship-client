'use client';

import { useCallback, useState } from 'react';
import { ArrowLeft, MessageCircle, Send } from 'lucide-react';
import {
  getInAppConversations,
  getInAppConversation,
  sendInAppMessage,
  markInAppReceiptRead,
  type InAppConversation,
} from '@/lib/api/auth';
import { markReceivedRead } from '@/lib/api/read-receipts';
import { useStepUp } from '@/components/ministry/use-step-up';
import { ChatMessage } from '@/components/shared/chat-message';
import { useCommunications } from '@/components/shared/communications-provider';
import { LoadError } from '@/components/shared/load-error';
import { useLoad } from '@/lib/api/use-load';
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

function Thread({
  conversation,
  onRead,
  onBack,
}: {
  conversation: InAppConversation;
  onRead: () => void;
  onBack: () => void;
}) {
  const load = useCallback(async () => {
    const thread = await getInAppConversation(conversation.id);
    void markReceivedRead(thread, markInAppReceiptRead).then((marked) => {
      if (marked) onRead();
    });
    return thread;
  }, [conversation.id, onRead]);
  const messages = useLoad(load);
  const [body, setBody] = useState('');
  const [sending, setSending] = useState(false);
  const { runWithStepUp, stepUpDialog } = useStepUp();

  const handleSend = async () => {
    const text = body.trim();
    if (!text || sending) return;
    setSending(true);
    try {
      await runWithStepUp(
        () => sendInAppMessage(conversation.id, { body: text }),
        () => {
          setBody('');
          messages.reload();
        }
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not send message.');
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <div className="flex items-center gap-2 border-b border-[#f0f0f0] px-3 py-3 md:px-5">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to conversations"
          className="flex size-9 shrink-0 items-center justify-center rounded-[8px] text-[#555] hover:bg-[#f5f5f5] md:hidden"
        >
          <ArrowLeft className="size-4" />
        </button>
        <div className="min-w-0">
          <p className="truncate text-[14px] font-semibold">{conversation.subject || 'Conversation'}</p>
          <p className="text-[12px] text-brand-gray-400">
            {conversation.type?.replace(/_/g, ' ')}
          </p>
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-2 overflow-y-auto bg-[#f7f8fc] p-5">
        {messages.failed ? (
          <LoadError message="Messages could not be loaded." onRetry={messages.reload} />
        ) : !messages.data ? (
          <p role="status" className="text-center text-[13px] text-brand-gray-400">Loading…</p>
        ) : messages.data.length === 0 ? (
          <p className="text-center text-[13px] text-brand-gray-400">No messages yet.</p>
        ) : (
          messages.data.map((msg) => (
            <ChatMessage key={msg.id} message={msg} time={formatDate(msg.createdAt)} />
          ))
        )}
      </div>

      {!conversation.closed && (
        <div className="flex items-center gap-2 border-t border-[#f0f0f0] px-4 py-3">
          <input
            type="text"
            value={body}
            onChange={(e) => setBody(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void handleSend(); } }}
            placeholder="Type a message…"
            aria-label="Message"
            className="min-w-0 flex-1 rounded-[8px] border border-[#e5e5e5] px-3 py-2 text-[13px] outline-none focus:border-brand-blue"
          />
          <button
            type="button"
            onClick={() => void handleSend()}
            disabled={sending || !body.trim()}
            aria-label="Send message"
            className="flex size-9 shrink-0 items-center justify-center rounded-[8px] bg-brand-blue text-white transition-opacity disabled:opacity-50"
          >
            <Send className="size-4" />
          </button>
        </div>
      )}
      {stepUpDialog}
    </>
  );
}

export default function MinistryLiveChatPage() {
  const conversations = useLoad(getInAppConversations);
  const [selected, setSelected] = useState<InAppConversation | null>(null);
  const { refresh } = useCommunications();
  const { reload } = conversations;
  const handleRead = useCallback(() => {
    reload();
    void refresh();
  }, [reload, refresh]);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-start gap-4">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-[10px] bg-brand-blue/10">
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
        {/* On a phone the list and the open conversation take turns. */}
        <div
          className={cn(
            'w-full shrink-0 overflow-y-auto md:w-[260px] md:border-r md:border-[#f0f0f0]',
            selected && 'hidden md:block',
          )}
        >
          {conversations.failed ? (
            <LoadError message="Conversations could not be loaded." onRetry={conversations.reload} />
          ) : !conversations.data ? (
            <p role="status" className="p-4 text-center text-[13px] text-brand-gray-400">Loading…</p>
          ) : conversations.data.length === 0 ? (
            <p className="p-4 text-center text-[13px] text-brand-gray-400">No conversations yet.</p>
          ) : (
            conversations.data.map((conv) => (
              <button
                key={conv.id}
                type="button"
                onClick={() => setSelected(conv)}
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

        <div className={cn('min-w-0 flex-1 flex-col', selected ? 'flex' : 'hidden md:flex')}>
          {!selected ? (
            <div className="flex flex-1 items-center justify-center text-[14px] text-brand-gray-400">
              Select a conversation
            </div>
          ) : (
            <Thread
              key={selected.id}
              conversation={selected}
              onRead={handleRead}
              onBack={() => setSelected(null)}
            />
          )}
        </div>
      </div>
    </div>
  );
}

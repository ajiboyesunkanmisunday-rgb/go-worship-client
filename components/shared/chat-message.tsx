import type { InAppCommunication } from '@/lib/api/auth';
import { cn } from '@/lib/utils';

/**
 * One message in a conversation: sent messages sit on the right, received ones
 * on the left. The API gives the reader a receipt only for what they received.
 */
export function ChatMessage({
  message,
  time,
  compact = false,
}: {
  message: InAppCommunication;
  time: string;
  /** Smaller sizes for the floating chat window. */
  compact?: boolean;
}) {
  const sent = !message.receiptId;
  return (
    <div className={cn('flex flex-col gap-0.5', sent ? 'items-end' : 'items-start')}>
      {sent ? (
        <span className="sr-only">You</span>
      ) : (
        <span className={cn('ml-1 text-brand-gray-400', compact ? 'text-[10px]' : 'text-[11px] font-medium')}>
          {message.senderDisplayName}
        </span>
      )}
      <div
        className={cn(
          'break-words [overflow-wrap:anywhere]',
          compact
            ? 'max-w-[85%] rounded-[14px] px-3 py-2 text-[12px] leading-snug'
            : 'max-w-[65%] rounded-[18px] px-4 py-2.5 text-[13px] leading-relaxed',
          sent ? 'bg-brand-blue text-white' : 'bg-white text-[#111] shadow-sm',
          sent
            ? compact ? 'rounded-br-[3px]' : 'rounded-br-[4px]'
            : compact ? 'rounded-bl-[3px]' : 'rounded-bl-[4px]',
        )}
      >
        {message.body}
      </div>
      <span className={cn('text-[10px] text-brand-gray-400', !compact && 'mt-0.5', sent ? 'mr-1' : 'ml-1')}>
        {time}
      </span>
    </div>
  );
}

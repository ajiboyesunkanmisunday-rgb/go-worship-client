import { ArrowLeft } from 'lucide-react';

// Below Tailwind's md breakpoint a chat page shows its list or the open
// conversation, never both.

/** True when the list and a conversation are on screen together. */
export const showsBothChatPanes = () => window.matchMedia('(min-width: 768px)').matches;

/** Returns from an open conversation to the list. */
export function ChatBackButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Back to conversations"
      className="flex size-9 shrink-0 items-center justify-center rounded-[8px] text-[#555] hover:bg-[#f5f5f5] md:hidden"
    >
      <ArrowLeft className="size-4" />
    </button>
  );
}

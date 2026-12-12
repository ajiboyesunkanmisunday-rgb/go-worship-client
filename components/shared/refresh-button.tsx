import { RefreshCw } from 'lucide-react';
import { cn } from '@/lib/utils';

export function RefreshButton({
  onClick,
  busy,
  className,
}: {
  onClick: () => void;
  busy: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={busy}
      className={cn(
        'flex h-[36px] items-center gap-1.5 rounded-[8px] border border-[#e2e8f0] bg-white px-3 text-[13px] font-medium text-brand-gray-500 hover:text-brand-blue disabled:opacity-50',
        className
      )}
    >
      <RefreshCw aria-hidden="true" className={cn('size-3.5', busy && 'animate-spin')} />
      Refresh
    </button>
  );
}

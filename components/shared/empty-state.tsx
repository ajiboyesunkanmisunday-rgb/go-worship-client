import type { ReactNode } from 'react';
import { Inbox } from 'lucide-react';
import { cn } from '@/lib/utils';

type EmptyStateProps = {
  title: string;
  hint?: string;
  action?: ReactNode;
  compact?: boolean;
  className?: string;
};

/** Shown wherever a list, table or panel has nothing to display. */
export function EmptyState({ title, hint, action, compact = false, className }: EmptyStateProps) {
  return (
    <div
      role="status"
      className={cn(
        'flex w-full flex-col items-center justify-center gap-1 text-center',
        compact ? 'py-6' : 'py-10',
        className
      )}
    >
      <span
        aria-hidden="true"
        className="mb-2 flex size-12 items-center justify-center rounded-full bg-brand-blue/10 text-brand-blue"
      >
        <Inbox className="size-6" />
      </span>
      <p className="text-card-title text-brand-gray-700">{title}</p>
      {hint && <p className="max-w-[340px] text-[13px] leading-5 text-brand-gray-500">{hint}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}

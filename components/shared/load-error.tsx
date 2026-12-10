import { cn } from '@/lib/utils';

/** Stands in for content that failed to load, so it is never mistaken for an empty result. */
export function LoadError({
  message,
  onRetry,
  className,
}: {
  message: string;
  onRetry?: () => void;
  className?: string;
}) {
  return (
    <div
      role="alert"
      className={cn(
        'flex w-full flex-col items-center gap-3 rounded-[12px] border border-red-200 bg-red-50 px-6 py-4 text-center',
        className
      )}
    >
      <p className="text-[13px] text-red-700">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="rounded-[8px] border border-red-200 bg-white px-4 py-1.5 text-[13px] font-medium text-red-700 hover:bg-red-100"
        >
          Try again
        </button>
      )}
    </div>
  );
}

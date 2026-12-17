import { cn } from '@/lib/utils';

export function SortToggle({ newest, onChange }: { newest: boolean; onChange: (newest: boolean) => void }) {
  return (
    <div className="flex items-center gap-1.5 text-[11px]">
      {[true, false].map((option) => (
        <button
          key={String(option)}
          type="button"
          aria-pressed={newest === option}
          onClick={() => onChange(option)}
          className={cn('rounded-full px-4 py-1.5 text-white max-sm:py-2.5', newest === option ? 'bg-[#333]' : 'bg-[#8a8a8a]')}
        >
          {option ? 'Newest' : 'Oldest'}
        </button>
      ))}
    </div>
  );
}

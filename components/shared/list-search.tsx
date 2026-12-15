'use client';

import { Search } from 'lucide-react';
import { cn } from '@/lib/utils';

/** A search box for a list that is already loaded in full; the list narrows as the reader types. */
export function ListSearch({
  value,
  onChange,
  label,
  placeholder = 'Search by name',
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  /** Names the list being searched, for screen readers. */
  label: string;
  placeholder?: string;
  className?: string;
}) {
  return (
    <div className={cn('relative w-full max-w-[320px]', className)}>
      <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-brand-gray-500" />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label={label}
        placeholder={placeholder}
        className="h-10 w-full rounded-[10px] border border-[#d9dce5] bg-white pl-9 pr-3 text-[14px] outline-none focus:border-brand-blue focus:ring-[3px] focus:ring-brand-blue/20"
      />
    </div>
  );
}

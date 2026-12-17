'use client';

import { cn } from '@/lib/utils';
import { Search, X } from 'lucide-react';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';

let sharedQuery = '';
const listeners = new Set<() => void>();

function publishQuery(query: string) {
  sharedQuery = query;
  listeners.forEach((notify) => notify());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** The top-bar search text, for tables that filter all their pages themselves. */
export function useTopbarQuery() {
  return useSyncExternalStore(subscribe, () => sharedQuery, () => '');
}

/**
 * Portal top-bar search. Tables that call `useTopbarQuery` filter their own
 * data; on other tables it hides the rendered rows that do not match.
 */
export function TopbarSearch({
  tone = 'light',
  className,
}: {
  tone?: 'light' | 'dark';
  className?: string;
}) {
  const [query, setQuery] = useState('');
  const touched = useRef(false);

  useEffect(() => {
    const q = query.trim().toLowerCase();
    if (q) touched.current = true;
    publishQuery(query);
    if (!touched.current) return;

    const rows = document.querySelectorAll<HTMLElement>(
      'table:not([data-filters-own-rows]) tbody tr'
    );
    rows.forEach((tr) => {
      const text = (tr.textContent ?? '').toLowerCase();
      tr.style.display = !q || text.includes(q) ? '' : 'none';
    });

    return () => {
      rows.forEach((tr) => {
        tr.style.display = '';
      });
    };
  }, [query]);

  useEffect(() => () => publishQuery(''), []);

  const dark = tone === 'dark';

  return (
    <div
      className={cn(
        'flex items-center gap-3 px-4',
        dark
          ? 'h-[40px] w-full max-w-[320px] rounded-full bg-white/10'
          : 'h-10 w-full max-w-[300px] rounded-[8px] bg-[#f4f7ff]',
        className
      )}
    >
      <Search
        className={cn(
          'size-[17px] shrink-0',
          dark ? 'text-white/60' : 'text-brand-gray-500'
        )}
      />
      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search this page"
        aria-label="Search this page"
        className={cn(
          'h-full w-full bg-transparent text-[13px] outline-none max-sm:text-[16px]',
          dark
            ? 'text-white placeholder:text-white/60'
            : 'placeholder:text-brand-gray-500'
        )}
      />
      {query && (
        <button
          type="button"
          onClick={() => setQuery('')}
          aria-label="Clear search"
          className={cn(
            'shrink-0 transition-opacity hover:opacity-70',
            dark ? 'text-white/70' : 'text-brand-gray-500'
          )}
        >
          <X className="size-3.5" />
        </button>
      )}
    </div>
  );
}

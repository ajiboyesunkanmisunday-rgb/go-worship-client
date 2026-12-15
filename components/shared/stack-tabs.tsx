'use client';

import { useId, useRef, type KeyboardEvent, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

type Props<T extends string> = {
  tabs: readonly T[];
  value: T;
  onChange: (tab: T) => void;
  /** Names the tab group for screen readers. */
  label: string;
  /** What the tab shows, when that is more than its value. */
  renderLabel?: (tab: T) => ReactNode;
  /** The content of the selected tab. */
  children: ReactNode;
  className?: string;
};

/**
 * Filter tabs drawn as a stack of cards: each tab sticks out above the cards, the
 * selected one is raised and joined to the front card, and two cards peek out
 * beneath it. Colours come from the brand variables.
 */
export function StackTabs<T extends string>({
  tabs,
  value,
  onChange,
  label,
  renderLabel,
  children,
  className,
}: Props<T>) {
  const id = useId();
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});
  const selected = tabs.indexOf(value);

  function onKeyDown(event: KeyboardEvent, index: number) {
    const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const next = tabs[(index + step + tabs.length) % tabs.length];
    onChange(next);
    refs.current[next]?.focus();
  }

  return (
    <div className={cn('flex flex-col', className)}>
      <div
        role="tablist"
        aria-label={label}
        className="-mb-px flex items-end gap-1 overflow-x-auto px-1 pt-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {tabs.map((tab, index) => {
          const active = tab === value;
          return (
            <button
              key={tab}
              ref={(node) => {
                refs.current[tab] = node;
              }}
              id={`${id}-tab-${index}`}
              type="button"
              role="tab"
              aria-selected={active}
              aria-controls={`${id}-panel`}
              tabIndex={active ? 0 : -1}
              onClick={() => onChange(tab)}
              onKeyDown={(event) => onKeyDown(event, index)}
              className={cn(
                'relative shrink-0 whitespace-nowrap rounded-t-[12px] px-5 text-[13px] font-medium transition-all',
                active
                  ? 'z-10 bg-brand-blue py-3 text-white'
                  : 'bg-brand-blue/10 py-2 text-brand-blue hover:bg-brand-blue/20'
              )}
            >
              {renderLabel ? renderLabel(tab) : tab}
            </button>
          );
        })}
      </div>
      <div
        role="tabpanel"
        id={`${id}-panel`}
        aria-labelledby={`${id}-tab-${selected}`}
        className={cn(
          'mb-4 rounded-b-[14px] rounded-tr-[14px] border-t-[3px] border-t-brand-blue bg-white p-3 sm:p-4',
          selected > 0 && 'rounded-tl-[14px]',
          'shadow-[0_6px_0_-2px_color-mix(in_srgb,var(--brand-blue)_28%,white),0_12px_0_-4px_color-mix(in_srgb,var(--brand-blue)_14%,white)]'
        )}
      >
        {children}
      </div>
    </div>
  );
}

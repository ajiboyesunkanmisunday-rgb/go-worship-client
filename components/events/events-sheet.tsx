'use client';

import { useMemo } from 'react';
import { SheetPage } from '../ui/sheet-page';
import { cn } from '@/lib/utils';
import { EventCard } from './event-card';
import { EventsLoadError } from './events-load-error';
import { useMemberEvents } from './use-member-events';

type Props = {
  title: string;
  description: string;
  emptyMessage: string;
  list: 'upcoming' | 'registered' | 'past';
  isIntercepted?: boolean;
};

export function EventsSheet({ title, description, emptyMessage, list, isIntercepted }: Props) {
  const returnUrl = useMemo(
    () => (isIntercepted ? undefined : '/dashboard/events'),
    [isIntercepted]
  );
  const { state, reload } = useMemberEvents();

  return (
    <SheetPage className="w-full max-w-[700px]! gap-0" backLink={returnUrl}>
      <div
        className={cn(
          'w-full h-full flex flex-col justify-start items-center gap-6 md:gap-10',
          'px-6 pt-[50px] md:pt-[80px] md:px-[40px] pb-6 overflow-y-auto'
        )}
      >
        <div className="w-full flex flex-col justify-start items-center gap-4">
          <h2
            className={cn(
              'text-[#212121] text-center text-[20px] md:text-[32px]',
              'font-bold font-poppins leading-[109%] tracking-[-1%]'
            )}
          >
            {title}
          </h2>
          <p
            className={cn(
              'font-poppins font-light text-center text-[18px]',
              'leading-[149%] tracking-[0%] max-w-[332px] md:max-w-[427px]'
            )}
          >
            {description}
          </p>
        </div>

        <div className="w-full flex flex-col justify-start items-start gap-6">
          {state.status === 'loading' ? (
            <p role="status" className="w-full text-center text-[14px] text-brand-gray-400">Loading events…</p>
          ) : state.status === 'failed' ? (
            <EventsLoadError unavailable={state.unavailable} onRetry={reload} />
          ) : state[list].length === 0 ? (
            <p className="w-full text-center text-[14px] text-brand-gray-400">{emptyMessage}</p>
          ) : (
            state[list].map((event) => (
              <EventCard key={event.id} event={event} isPast={list === 'past'} />
            ))
          )}
        </div>
      </div>
    </SheetPage>
  );
}

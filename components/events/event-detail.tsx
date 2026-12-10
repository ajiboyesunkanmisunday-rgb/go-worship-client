'use client';

import { useMemo } from 'react';
import { SheetPage } from '../ui/sheet-page';
import Link from 'next/link';
import { ChurchLetterhead } from '@/components/shared/church-letterhead';
import type { SiteBranding } from '@/lib/api/bootstrap';
import { cn } from '@/lib/utils';
import { NoDataPlaceholder } from '../ui/no-data-placeholder';
import { EventsLoadError } from './events-load-error';
import { findMemberEvent, formatEventTime, useMemberEvents } from './use-member-events';

type Props = {
  isIntercepted?: boolean;
  id: string;
  branding?: SiteBranding;
};

export function EventDetail({ isIntercepted = false, id, branding }: Props) {
  const returnUrl = useMemo(
    () => (isIntercepted ? undefined : '/dashboard/events'),
    [isIntercepted]
  );
  const { state, reload } = useMemberEvents();
  const event = state.status === 'ready' ? findMemberEvent(state, id) : undefined;
  const isPast = state.status === 'ready' && state.past.some((e) => e.id === id);

  let content;
  if (state.status === 'loading') {
    content = <p role="status" className="text-[14px] text-brand-gray-400">Loading event…</p>;
  } else if (state.status === 'failed') {
    content = <EventsLoadError unavailable={state.unavailable} onRetry={reload} />;
  } else if (!event) {
    content = (
      <NoDataPlaceholder
        message="Sorry, we couldn't find the event you were looking for."
        color="var(--brand-blue)"
        iconClassName="size-[45px]"
      />
    );
  } else {
    content = (
      <>
        <ChurchLetterhead branding={branding} />

        <div className="w-full flex flex-col justify-start items-start gap-4">
          <h1 className="font-medium text-[18px] md:text-[22px] leading-[119%] tracking-[0%]">
            {event.title}
          </h1>

          <p className="text-[14px] text-brand-gray-500">
            {[formatEventTime(event.startAt), event.location].filter(Boolean).join(' · ')}
          </p>

          {event.description && (
            <p className="leading-[128%] tracking-[0%] text-justify">{event.description}</p>
          )}
        </div>

        {!isPast && (
          <div className="w-full flex flex-col justify-start items-start gap-4">
            {event.registered ? (
              <p role="status" className="text-[14px] font-medium text-[#22A45D]">
                You are registered for this event.
              </p>
            ) : event.registrationRequired ? (
              <Link
                href={`/dashboard/events/${event.id}/register`}
                className="flex h-[45.8px] w-full items-center justify-center rounded-[8px] bg-brand-blue text-[18px] font-medium text-white no-underline hover:opacity-90"
              >
                Register
              </Link>
            ) : (
              <p className="text-[14px] text-brand-gray-500">No registration needed.</p>
            )}
          </div>
        )}
      </>
    );
  }

  return (
    <SheetPage className="w-full max-w-[600px]! gap-0" backLink={returnUrl}>
      <div
        className={cn(
          'w-full h-full flex flex-col justify-start items-center gap-6 md:gap-10',
          'px-6 pt-[50px] md:pt-[80px] md:px-[60px] pb-6'
        )}
      >
        {content}
      </div>
    </SheetPage>
  );
}

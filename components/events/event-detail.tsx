'use client';

import { useMemo, useState, useEffect } from 'react';
import { SheetPage } from '../ui/sheet-page';
import Link from 'next/link';
import { ChurchLetterhead } from '@/components/shared/church-letterhead';
import type { SiteBranding } from '@/lib/api/bootstrap';
import { cn } from '@/lib/utils';
import type { Event } from '@/types/event';
import { NoDataPlaceholder } from '../ui/no-data-placeholder';
import { getSelfEvent } from '@/lib/api/tenant';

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

  const [event, setEvent] = useState<Event | null>(null);

  useEffect(() => {
    getSelfEvent(id).then((e) => {
      if (!e) return;
      setEvent({
        id: e.id,
        name: e.name,
        eventDate: e.eventDate,
        eventTime: e.eventTime || '00:00',
        location: e.location,
        type: e.type,
        status: e.status.toLowerCase(),
        createdAt: e.createdAt,
        registered: true,
        eventImg: '',
        description: e.description,
      });
    }).catch(() => {});
  }, [id]);

  let content = null;
  if (event) {
    content = (
      <>
        <ChurchLetterhead branding={branding} />

        <div className="w-full flex flex-col justify-start items-start gap-4">
          <h1 className="font-medium text-[18px] md:text-[22px] leading-[119%] tracking-[0%]">
            {event.name}
          </h1>

          <p className="text-[14px] text-brand-gray-500">
            {[event.eventDate, event.eventTime, event.location].filter(Boolean).join(' · ')}
          </p>

          {event.description && (
            <p className="leading-[128%] tracking-[0%] text-justify">{event.description}</p>
          )}
        </div>

        <div className="w-full flex flex-col justify-start items-start gap-4">
          <Link
            href={`/dashboard/events/${event.id}/register`}
            className="flex h-[45.8px] w-full items-center justify-center rounded-[8px] bg-brand-blue text-[18px] font-medium text-white no-underline hover:opacity-90"
          >
            Register
          </Link>
        </div>
      </>
    );
  }

  if (!event) {
    content = (
      <NoDataPlaceholder
        message="Sorry, we couldn't find the event you were looking for."
        color="#243F84"
        iconClassName="size-[45px]"
      />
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

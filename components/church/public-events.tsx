'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { LoadError } from '@/components/shared/load-error';
import { UnavailableNotice, isUnavailableError } from '@/components/shared/unavailable-notice';
import { PUBLIC_EVENTS_PAGE_SIZE, getPublicChurchEvents, type ChurchEvent } from '@/lib/api/church';
import { downloadCalendar } from '@/lib/church-calendar';

const BUTTON = 'rounded-[8px] border border-[#ddd] bg-white px-3 py-1.5 text-[13px] font-medium no-underline hover:bg-[#f5f5f5] disabled:opacity-50';
const PRIMARY = 'rounded-[8px] bg-brand-blue px-4 py-2 text-[13px] font-medium text-white no-underline hover:opacity-90';

const formatDate = (value: string) =>
  new Date(value).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });

function DateTile({ value }: { value: string }) {
  const date = new Date(value);
  return (
    <span aria-hidden="true" className="flex size-16 shrink-0 flex-col items-center justify-center rounded-[12px] bg-brand-blue text-white">
      <span className="text-[22px] font-bold leading-none">{date.getDate()}</span>
      <span className="mt-1 text-[11px] font-semibold uppercase tracking-widest">
        {date.toLocaleDateString(undefined, { month: 'short' })}
      </span>
    </span>
  );
}

export function PublicEvents() {
  const [page, setPage] = useState(0);
  const [loaded, setLoaded] = useState<{ page: number; events: ChurchEvent[] } | null>(null);
  const [unavailable, setUnavailable] = useState(false);
  const [failedPage, setFailedPage] = useState<number | null>(null);
  const [attempt, setAttempt] = useState(0);

  const events = loaded?.page === page ? loaded.events : null;
  const failed = failedPage === page;

  useEffect(() => {
    let live = true;
    getPublicChurchEvents(page)
      .then((result) => { if (live) setLoaded({ page, events: result }); })
      .catch((e: unknown) => {
        if (!live) return;
        if (isUnavailableError(e)) setUnavailable(true);
        else setFailedPage(page);
      });
    return () => { live = false; };
  }, [page, attempt]);

  return (
    <div className="flex flex-col gap-5">
      {unavailable && (
        <UnavailableNotice title="Events are not available yet">
          This church has not made its events available online yet.
        </UnavailableNotice>
      )}
      {failed && (
        <LoadError
          message="Events could not be loaded."
          onRetry={() => { setFailedPage(null); setAttempt((n) => n + 1); }}
        />
      )}
      {!events && !unavailable && !failed && <p role="status" className="text-[13px] text-brand-gray-400">Loading upcoming events…</p>}
      {events && !unavailable && events.length === 0 && page === 0 && (
        <p className="rounded-[14px] bg-white p-8 text-center text-[13px] text-brand-gray-500">
          No upcoming events have been published yet.
        </p>
      )}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {events?.map((event) => (
          <article key={event.id} className="flex flex-col gap-2 rounded-[14px] bg-white p-5 shadow-sm">
            <div className="flex items-center gap-4">
              <DateTile value={event.startAt} />
              <div className="min-w-0">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-brand-gray-500">
                  {event.eventType.replaceAll('_', ' ')}
                </span>
                <h2 className="text-[18px] font-bold leading-snug">{event.title}</h2>
              </div>
            </div>
            <p className="text-[13px]">
              {formatDate(event.startAt)}{event.endAt ? ` – ${formatDate(event.endAt)}` : ''}
            </p>
            <p className="text-[13px] text-brand-gray-500">
              {[event.location, event.campusName].filter(Boolean).join(' · ')}
            </p>
            {event.description && <p className="line-clamp-3 text-[13px]">{event.description}</p>}
            <div className="mt-auto flex flex-wrap items-center gap-2 pt-2">
              <button type="button" className={BUTTON} onClick={() => downloadCalendar(event)}>Add to calendar</button>
              {event.registrationRequired ? (
                <Link href={`/auth/login?next=${encodeURIComponent(`/dashboard/events/${event.id}/register`)}`} className={PRIMARY}>
                  Sign in to register
                </Link>
              ) : (
                <span className="text-[12px] text-brand-gray-500">No registration needed</span>
              )}
            </div>
          </article>
        ))}
      </div>

      {(page > 0 || (events?.length ?? 0) > 0) && (
        <div className="flex items-center justify-end gap-3 text-[13px]">
          <button type="button" className={BUTTON} disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</button>
          <span>Page {page + 1}</span>
          <button
            type="button"
            className={BUTTON}
            disabled={!events || events.length < PUBLIC_EVENTS_PAGE_SIZE}
            onClick={() => setPage(page + 1)}
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}

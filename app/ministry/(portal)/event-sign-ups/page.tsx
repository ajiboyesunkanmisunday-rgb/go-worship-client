'use client';

import { useState } from 'react';
import { EventRegistrations } from '@/components/ministry/event-registrations';
import { LoadError } from '@/components/shared/load-error';
import { getVisitorFollowUpOptions } from '@/lib/api/tenant';
import { useLoad } from '@/lib/api/use-load';

// The API refuses staff both event lists, but names the church's events among the follow-up form's choices.
const loadEvents = () => getVisitorFollowUpOptions().then((options) => options.events);

export default function EventSignUpsPage() {
  const events = useLoad(loadEvents);
  const [chosen, setChosen] = useState('');
  const eventId = chosen || events.data?.[0]?.id;

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-[26px] font-bold lg:text-[32px]">Event sign-ups</h1>
        <p className="mt-1 text-[13px] text-brand-gray-500">
          People who have signed up for your church&apos;s events.
        </p>
      </div>

      {events.failed ? (
        <LoadError message="Events could not be loaded." onRetry={events.reload} />
      ) : !events.data ? (
        <p role="status" className="text-[13px] text-brand-gray-500">Loading events…</p>
      ) : events.data.length === 0 ? (
        <p className="rounded-[14px] bg-white px-5 py-8 text-center text-[13px] text-brand-gray-500">
          There are no events yet.
        </p>
      ) : (
        <>
          <label className="flex max-w-[420px] flex-col gap-1.5 text-[12px] font-medium text-[#333]">
            Event
            <select
              value={eventId}
              onChange={(e) => setChosen(e.target.value)}
              className="h-[40px] rounded-[8px] border border-[#ddd] bg-white px-3 text-[13px]"
            >
              {events.data.map((event) => (
                <option key={event.id} value={event.id}>
                  {event.name}
                </option>
              ))}
            </select>
          </label>
          {eventId && (
            <div className="overflow-x-auto rounded-[14px] bg-white p-5">
              <EventRegistrations key={eventId} eventId={eventId} />
            </div>
          )}
        </>
      )}
    </div>
  );
}

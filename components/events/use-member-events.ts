'use client';

import { useCallback, useEffect, useState } from 'react';
import { getMemberUpcomingEvents, getMyEventRegistrations } from '@/lib/api/customer';
import { isUnavailableError } from '@/components/shared/unavailable-notice';

export type MemberEvent = {
  id: string;
  title: string;
  description?: string;
  eventType?: string;
  startAt?: string;
  location?: string;
  registrationRequired: boolean;
  registered: boolean;
};

type Events = {
  upcoming: MemberEvent[];
  /** Events the member is registered for that have not taken place yet. */
  registered: MemberEvent[];
  /** Events the member registered for that have taken place. */
  past: MemberEvent[];
};

export type MemberEventsState =
  | { status: 'loading' }
  | { status: 'failed'; unavailable: boolean }
  | ({ status: 'ready' } & Events);

async function loadMemberEvents(): Promise<Events> {
  const [events, registrations] = await Promise.all([
    getMemberUpcomingEvents(),
    getMyEventRegistrations(),
  ]);
  const active = registrations.filter((r) => !r.status.toUpperCase().startsWith('CANCEL'));
  const activeIds = new Set(active.map((r) => r.eventId));

  const upcoming: MemberEvent[] = events.map((e) => ({
    id: e.id,
    title: e.title,
    description: e.description,
    eventType: e.eventType,
    startAt: e.startAt,
    location: e.location,
    registrationRequired: e.registrationRequired,
    registered: activeIds.has(e.id),
  }));
  const upcomingById = new Map(upcoming.map((e) => [e.id, e]));

  const registered: MemberEvent[] = [];
  const past: MemberEvent[] = [];
  const now = Date.now();
  for (const r of active) {
    const listed = upcomingById.get(r.eventId);
    if (listed) {
      registered.push(listed);
      continue;
    }
    const event: MemberEvent = {
      id: r.eventId,
      title: r.eventTitle,
      startAt: r.startAt,
      location: r.location,
      registrationRequired: true,
      registered: true,
    };
    if (r.startAt && new Date(r.startAt).getTime() < now) past.push(event);
    else registered.push(event);
  }
  return { upcoming, registered, past };
}

export function useMemberEvents() {
  const [state, setState] = useState<MemberEventsState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let live = true;
    loadMemberEvents()
      .then((events) => {
        if (live) setState({ status: 'ready', ...events });
      })
      .catch((e: unknown) => {
        if (live) setState({ status: 'failed', unavailable: isUnavailableError(e) });
      });
    return () => {
      live = false;
    };
  }, [attempt]);

  const reload = useCallback(() => {
    setState({ status: 'loading' });
    setAttempt((n) => n + 1);
  }, []);

  return { state, reload };
}

export function findMemberEvent(events: Events, id: string): MemberEvent | undefined {
  return [...events.upcoming, ...events.registered, ...events.past].find((e) => e.id === id);
}

/** Date and time in the viewer's time zone; empty when the event has no usable start. */
export function formatEventTime(startAt?: string): string {
  const date = startAt ? new Date(startAt) : null;
  if (!date || Number.isNaN(date.getTime())) return '';
  return date.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
}

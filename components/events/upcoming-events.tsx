'use client';

import { EventsSheet } from './events-sheet';

export function UpcomingEvents({ isIntercepted = false }: { isIntercepted?: boolean }) {
  return (
    <EventsSheet
      title="Upcoming Events"
      description="Stay updated with upcoming gatherings, services, and church activities."
      emptyMessage="No upcoming events."
      list="upcoming"
      isIntercepted={isIntercepted}
    />
  );
}

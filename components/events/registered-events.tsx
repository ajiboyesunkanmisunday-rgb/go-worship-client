'use client';

import { EventsSheet } from './events-sheet';

export function RegisteredEvents({ isIntercepted = false }: { isIntercepted?: boolean }) {
  return (
    <EventsSheet
      title="Registered Events"
      description="Upcoming events you have registered for."
      emptyMessage="You are not registered for any upcoming events."
      list="registered"
      isIntercepted={isIntercepted}
    />
  );
}

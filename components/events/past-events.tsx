'use client';

import { EventsSheet } from './events-sheet';

export function PastEvents({ isIntercepted = false }: { isIntercepted?: boolean }) {
  return (
    <EventsSheet
      title="Past Events"
      description="Events you registered for that have taken place."
      emptyMessage="No past events."
      list="past"
      isIntercepted={isIntercepted}
    />
  );
}

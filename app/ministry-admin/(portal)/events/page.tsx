'use client';

import {
  countUpcoming,
  EventsTable,
  QuickAccessCard,
  StatCard,
} from '@/components/ministry-admin/shared';
import { getTenantEvents } from '@/lib/api/tenant';
import { useLoad } from '@/lib/api/use-load';

export default function MinistryAdminEventsPage() {
  const events = useLoad(getTenantEvents);

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-4">
        <StatCard title="Total Events" value={events.data ? String(events.data.length) : '—'} variant="purple" />
        <StatCard title="Upcoming Events" value={events.data ? String(countUpcoming(events.data)) : '—'} />
        <div className="lg:col-span-2">
          <QuickAccessCard />
        </div>
      </div>

      <EventsTable title="Events activities" events={events} />
    </div>
  );
}

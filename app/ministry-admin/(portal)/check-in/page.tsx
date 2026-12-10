'use client';

import {
  EventsTable,
  QuickAccessCard,
  StatCard,
} from '@/components/ministry-admin/shared';
import { LoadError } from '@/components/shared/load-error';
import { UnavailableNotice } from '@/components/shared/unavailable-notice';
import { getUnifiedDashboard } from '@/lib/api/dashboard';
import { metricValue } from '@/lib/api/dashboard-metrics';
import { getTenantEvents } from '@/lib/api/tenant';
import { useLoad } from '@/lib/api/use-load';

const loadAllTime = () => getUnifiedDashboard('ALL_TIME', 'USD', 'ENGAGEMENT');

export default function MinistryAdminCheckInPage() {
  const events = useLoad(getTenantEvents);
  const allTime = useLoad(loadAllTime);

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-4">
        <StatCard title="Total Check in" value={metricValue(allTime.data, 'CHECKED_IN')} variant="purple" />
        <StatCard title="Total Events" value={events.data ? String(events.data.length) : '—'} />
        <div className="lg:col-span-2">
          <QuickAccessCard />
        </div>
      </div>

      {allTime.failed && <LoadError message="The check-in total could not be loaded." onRetry={allTime.reload} />}

      <UnavailableNotice title="Check-in is not available here yet">
        A church administrator can check people in from the Events page of the church admin portal.
      </UnavailableNotice>

      <EventsTable title="Events" events={events} />
    </div>
  );
}

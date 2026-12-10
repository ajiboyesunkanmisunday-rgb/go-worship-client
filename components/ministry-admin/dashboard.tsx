'use client';

import { useEffect, useState } from 'react';
import { getTenantEvents, getTenantBranding } from '@/lib/api/tenant';
import { getUnifiedDashboard } from '@/lib/api/dashboard';
import { metricValue } from '@/lib/api/dashboard-metrics';
import { useLoad } from '@/lib/api/use-load';
import { getProfile } from '@/lib/api/auth';
import { EventsTable, QuickAccessCard, StatCard } from './shared';
import { LoadError } from '@/components/shared/load-error';
import { SectionBlock } from '@/components/shared/section-block';

const loadEngagement = () => getUnifiedDashboard('LAST_30_DAYS', 'USD', 'ENGAGEMENT');

function HelloCard({ orgName, userName }: { orgName: string; userName: string }) {
  return (
    <div className="relative flex min-h-[190px] flex-col justify-center overflow-hidden rounded-[15px] border border-[#fdfdfd] bg-white p-8">
      <span className="pointer-events-none absolute -top-10 right-[-60px] size-[260px] rounded-full border-[16px] border-brand-orange/15" />
      <h1 className="relative text-[28px] font-medium lg:text-[32px]">
        Hello{userName ? `, ${userName}` : ''} 👋
      </h1>
      <p className="relative mt-3 max-w-[341px] font-poppins text-[15px] font-light">
        Welcome to the {orgName || 'Go Worship'} platform
      </p>
    </div>
  );
}

export function GroupLeaderDashboard() {
  const summary = useLoad(loadEngagement);
  const events = useLoad(getTenantEvents);
  const [orgName, setOrgName] = useState('');
  const [userName, setUserName] = useState('');

  useEffect(() => {
    getTenantBranding().then((b) => {
      if (b.organizationName) setOrgName(b.organizationName);
    }).catch(() => {});
    getProfile().then((p) => {
      const name = [p.firstName, p.lastName].filter(Boolean).join(' ');
      if (name) setUserName(name);
    }).catch(() => {});
  }, []);

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <HelloCard orgName={orgName} userName={userName} />
        <QuickAccessCard />
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Total Events" value={metricValue(summary.data, 'EVENTS_IN_PERIOD', 'EVENTS')} variant="purple" />
        <StatCard title="Total Registrations" value={metricValue(summary.data, 'REGISTRATIONS')} />
        <StatCard title="Upcoming Events" value={metricValue(summary.data, 'UPCOMING_EVENTS')} />
        <StatCard title="Total Checkin" value={metricValue(summary.data, 'CHECKED_IN')} />
      </div>

      {summary.failed && <LoadError message="The event figures could not be loaded." onRetry={summary.reload} />}
      {summary.data && summary.data.rawSections.length > 0 && (
        <div className="flex flex-col gap-6">
          {summary.data.rawSections.map((section) => (
            <SectionBlock key={section.type} section={section} accentColor="#454ae3" />
          ))}
        </div>
      )}

      <EventsTable title="Recent Events" events={events} limit={5} />
    </div>
  );
}

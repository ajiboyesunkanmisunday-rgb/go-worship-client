'use client';

import { StatCard } from '@/components/ministry/shared';
import { useEffect, useState } from 'react';
import { LoadingCard } from '@/components/ministry-admin/loading-card';
import { LoadError } from '@/components/shared/load-error';
import { SectionBlock } from '@/components/shared/section-block';
import { getProfile } from '@/lib/api/auth';
import { getUnifiedDashboard } from '@/lib/api/dashboard';
import { getTenantBranding, getTenantSeries, getTenantSermons } from '@/lib/api/tenant';
import { useLoad } from '@/lib/api/use-load';
import { publicationStatus } from './content';
import { SeriesTable } from './series-table';
import { QuickAccess } from './shared';

const loadContentDashboard = () => getUnifiedDashboard('LAST_30_DAYS', 'USD', 'CONTENT');

export function SermonAdminDashboard() {
  const series = useLoad(getTenantSeries);
  const sermons = useLoad(getTenantSermons);
  const summary = useLoad(loadContentDashboard);
  const [userName, setUserName] = useState('');
  const [orgName, setOrgName] = useState('');

  useEffect(() => {
    getProfile().then((p) => {
      const name = [p.firstName, p.lastName].filter(Boolean).join(' ');
      if (name) setUserName(name);
    }).catch(() => {});
    getTenantBranding().then((b) => {
      if (b.organizationName) setOrgName(b.organizationName);
    }).catch(() => {});
  }, []);

  const countSermons = (status: 'Published' | 'Draft') =>
    sermons.data ? String(sermons.data.filter((s) => publicationStatus(s) === status).length) : '—';

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1fr_1.15fr]">
        <div className="relative overflow-hidden rounded-[14px] bg-white p-6">
          <h1 className="text-[28px] font-bold lg:text-[32px]">Hello{userName ? `, ${userName}` : ''} 👋</h1>
          <p className="mt-2 max-w-[320px] text-[14px] text-brand-gray-500">
            Welcome to the {orgName || 'Go Worship'} platform
          </p>
          <span className="pointer-events-none absolute -right-8 top-8 size-[210px] rounded-full border-[6px] border-[#eef1fb]" />
          <span className="pointer-events-none absolute right-16 top-24 size-[130px] rounded-full border-[6px] border-[#e6ebf8]" />
        </div>

        <QuickAccess />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Total Series" value={series.data ? String(series.data.length) : '—'} variant="blue" />
        <StatCard title="Total Sermons" value={sermons.data ? String(sermons.data.length) : '—'} variant="white" />
        <StatCard title="Published Sermons" value={countSermons('Published')} variant="white" />
        <StatCard title="Draft Sermons" value={countSermons('Draft')} variant="white" />
      </div>

      {sermons.failed && <LoadError message="Sermons could not be loaded." onRetry={sermons.reload} />}

      {summary.failed && <LoadError message="The content summary could not be loaded." onRetry={summary.reload} />}
      {summary.data && summary.data.rawSections.length > 0 && (
        <div className="flex flex-col gap-6">
          {summary.data.rawSections.map((section) => (
            <SectionBlock key={section.type} section={section} />
          ))}
        </div>
      )}

      {series.failed ? (
        <LoadError message="Series could not be loaded." onRetry={series.reload} />
      ) : !series.data ? (
        <LoadingCard label="Loading series…" />
      ) : (
        <SeriesTable series={series.data} sermons={sermons.data} />
      )}
    </div>
  );
}

'use client';

import { StatCard } from '@/components/ministry/shared';
import { LoadingCard } from '@/components/ministry-admin/loading-card';
import { publicationStatus } from '@/components/sermon-admin/content';
import { SeriesTable } from '@/components/sermon-admin/series-table';
import { QuickAccess } from '@/components/sermon-admin/shared';
import { LoadError } from '@/components/shared/load-error';
import { getTenantSeries, getTenantSermons } from '@/lib/api/tenant';
import { useLoad } from '@/lib/api/use-load';

export default function SermonAdminSeriesPage() {
  const series = useLoad(getTenantSeries);
  const sermons = useLoad(getTenantSermons);

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[0.9fr_1.1fr]">
        <div className="grid grid-cols-2 gap-4">
          <StatCard title="Total Series" value={series.data ? String(series.data.length) : '—'} variant="blue" />
          <StatCard
            title="Draft Series"
            value={series.data ? String(series.data.filter((s) => publicationStatus(s) === 'Draft').length) : '—'}
            variant="white"
          />
        </div>
        <QuickAccess />
      </div>

      {sermons.failed && (
        <LoadError message="Sermon counts could not be loaded." onRetry={sermons.reload} />
      )}

      {series.failed ? (
        <LoadError message="Series could not be loaded." onRetry={series.reload} />
      ) : !series.data ? (
        <LoadingCard label="Loading series…" />
      ) : (
        <SeriesTable series={series.data} sermons={sermons.data} onChanged={series.reload} />
      )}
    </div>
  );
}

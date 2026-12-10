'use client';

import { useParams } from 'next/navigation';
import { useCallback } from 'react';
import { LoadingCard } from '@/components/ministry-admin/loading-card';
import { SeriesForm, SeriesSheet } from '@/components/sermon-admin/series-form';
import { LoadError } from '@/components/shared/load-error';
import { getTenantSeriesById } from '@/lib/api/tenant';
import { useLoad } from '@/lib/api/use-load';

export default function SermonAdminEditSeriesPage() {
  const { id } = useParams<{ id: string }>();
  const series = useLoad(useCallback(() => getTenantSeriesById(id), [id]));

  return (
    <SeriesSheet title="Edit Series" heading="Edit Series" intro="Update this sermon series.">
      {series.failed ? (
        <LoadError message="This series could not be loaded." onRetry={series.reload} />
      ) : !series.data ? (
        <LoadingCard label="Loading series…" />
      ) : (
        <SeriesForm series={{ ...series.data, id }} />
      )}
    </SeriesSheet>
  );
}

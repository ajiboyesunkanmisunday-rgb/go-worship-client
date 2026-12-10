'use client';

import { useState } from 'react';
import { StatCard } from '@/components/ministry/shared';
import { LoadingCard } from '@/components/ministry-admin/loading-card';
import {
  formatDate,
  publicationStatus,
  PUBLICATION_STATUSES,
  togglePublication,
} from '@/components/sermon-admin/content';
import {
  DataCard,
  PublishButton,
  QuickAccess,
  StatusText,
  ViewEditButton,
} from '@/components/sermon-admin/shared';
import { LoadError } from '@/components/shared/load-error';
import type { SmartRow } from '@/components/shared/smart-table';
import { getTenantSeries, getTenantSermons } from '@/lib/api/tenant';
import { useLoad } from '@/lib/api/use-load';

export default function SermonAdminSermonsPage() {
  const sermons = useLoad(getTenantSermons);
  const series = useLoad(getTenantSeries);
  const [busyId, setBusyId] = useState('');

  const seriesTitle = (seriesId: string | undefined) => {
    if (!seriesId) return '—';
    return series.data?.find((s) => (s.id ?? s.seriesId) === seriesId)?.title ?? '—';
  };

  const rows: SmartRow[] = (sermons.data ?? []).map((s) => {
    const id = s.id ?? s.sermonId ?? '';
    const title = s.title ?? '';
    const speaker = s.speakerName ?? '';
    const date = formatDate(s.sermonDate);
    const status = publicationStatus(s);
    const recording = s.mediaObjectKey ? 'Attached' : 'None';

    return {
      group: status,
      text: [title, speaker, seriesTitle(s.seriesId), date, status, recording],
      cells: [
        <span key="t" className="font-medium">{title}</span>,
        speaker,
        seriesTitle(s.seriesId),
        date,
        <StatusText key="s" value={status} />,
        recording,
        <div key="a" className="flex items-center gap-1.5">
          <ViewEditButton status={status} href={`/sermon-admin/sermons/${id}`} />
          <PublishButton
            status={status}
            disabled={busyId === id}
            onClick={async () => {
              setBusyId(id);
              if (await togglePublication('Sermon', id, status)) sermons.reload();
              setBusyId('');
            }}
          />
        </div>,
      ],
    };
  });

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[0.9fr_1.1fr]">
        <div className="grid grid-cols-2 gap-4">
          <StatCard title="Total Sermons" value={sermons.data ? String(sermons.data.length) : '—'} variant="blue" />
          <StatCard
            title="Draft Sermons"
            value={sermons.data ? String(sermons.data.filter((s) => publicationStatus(s) === 'Draft').length) : '—'}
            variant="white"
          />
        </div>
        <QuickAccess />
      </div>

      {series.failed && <LoadError message="Series names could not be loaded." onRetry={series.reload} />}

      {sermons.failed ? (
        <LoadError message="Sermons could not be loaded." onRetry={sermons.reload} />
      ) : !sermons.data ? (
        <LoadingCard label="Loading sermons…" />
      ) : (
        <DataCard
          title="Recent Activity"
          headers={['Sermon Title', 'Speaker', 'Series', 'Date', 'Status', 'Recording', '']}
          rows={rows}
          filterOptions={PUBLICATION_STATUSES}
          filterAll="All status"
        />
      )}
    </div>
  );
}

'use client';

import { useState } from 'react';
import type { SmartRow } from '@/components/shared/smart-table';
import type { TenantSeries, TenantSermon } from '@/lib/api/tenant';
import { formatDate, publicationStatus, PUBLICATION_STATUSES, togglePublication } from './content';
import { DataCard, PublishButton, StatusText, ViewEditButton } from './shared';

/**
 * Series list. `sermons` supplies the per-series counts and is undefined when
 * sermons could not be loaded. Publish buttons appear when `onChanged` is given.
 */
export function SeriesTable({
  series,
  sermons,
  onChanged,
}: {
  series: TenantSeries[];
  sermons: TenantSermon[] | undefined;
  onChanged?: () => void;
}) {
  const [busyId, setBusyId] = useState('');

  const rows: SmartRow[] = series.map((s) => {
    const id = s.id ?? s.seriesId ?? '';
    const name = s.title ?? '';
    const description = s.description ?? '';
    const count = sermons ? String(sermons.filter((sermon) => sermon.seriesId === id).length) : '—';
    const status = publicationStatus(s);
    const created = formatDate(s.createdAt);

    return {
      group: status,
      text: [name, description, count, status, created],
      cells: [
        <span key="n" className="font-medium">{name}</span>,
        description,
        count,
        <StatusText key="s" value={status} />,
        created,
        <div key="a" className="flex items-center gap-1.5">
          <ViewEditButton status={status} href={`/sermon-admin/series/${id}`} />
          {onChanged && (
            <PublishButton
              status={status}
              disabled={busyId === id}
              onClick={async () => {
                setBusyId(id);
                if (await togglePublication('Series', id, status)) onChanged();
                setBusyId('');
              }}
            />
          )}
        </div>,
      ],
    };
  });

  return (
    <DataCard
      title="Recent Activity"
      headers={['Series Name', 'Description', 'No. of Sermons', 'Status', 'Created On', '']}
      rows={rows}
      filterOptions={PUBLICATION_STATUSES}
      filterAll="All status"
    />
  );
}

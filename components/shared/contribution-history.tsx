'use client';

import { useEffect, useState } from 'react';
import { DetailList, DetailsDialog } from '@/components/shared/details-dialog';
import { Pager } from '@/components/shared/pager';
import { UnavailableNotice, isUnavailableError } from '@/components/shared/unavailable-notice';
import { api } from '@/lib/api/client';
import { formatMoney } from '@/lib/utils';
import { EmptyState } from '@/components/shared/empty-state';

type Contribution = {
  id: string;
  contributor?: string;
  email?: string;
  campus?: string;
  fund?: string;
  amount: number;
  currency: string;
  status: string;
  source?: string;
  createdAt?: string;
  receivedAt?: string;
  note?: string;
};

type ContributionPage = { content: Contribution[]; totalPages: number; totalElements: number };

/**
 * Detailed contribution records. With a member id it shows what staff may see
 * for that member; without one it shows the signed-in member's own records.
 */
export function ContributionHistory({ memberId }: { memberId?: string }) {
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(20);
  const [loaded, setLoaded] = useState<{ key: string; data: ContributionPage } | null>(null);
  const [error, setError] = useState('');
  const [unavailable, setUnavailable] = useState(false);
  const [selected, setSelected] = useState<Contribution | null>(null);

  const path = memberId
    ? `/tenant/members/${encodeURIComponent(memberId)}/contributions`
    : '/member/contributions';
  const key = `${path}|${page}|${size}`;
  const data = loaded?.key === key ? loaded.data : null;

  useEffect(() => {
    const controller = new AbortController();
    api
      .get<ContributionPage>(`${path}?page=${page}&size=${size}`, { signal: controller.signal })
      .then((result) => { if (!controller.signal.aborted) setLoaded({ key, data: result }); })
      .catch((e: unknown) => {
        if (controller.signal.aborted) return;
        if (isUnavailableError(e)) setUnavailable(true);
        else setError(e instanceof Error ? e.message : 'Could not load contributions.');
      });
    return () => controller.abort();
  }, [path, page, size, key]);

  const rows = data?.content ?? [];

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 data-page-heading className="text-page-title">
          {memberId ? 'Member contribution history' : 'My contributions'}
        </h1>
        <p className="mt-1 text-page-subtitle">
          {memberId ? 'Records belonging to this member in your church.' : 'Your contribution details, visible only to your account.'}
        </p>
      </div>

      {unavailable && (
        <UnavailableNotice title="Contributions are not available yet">
          Contribution records are not available for this church yet.
        </UnavailableNotice>
      )}
      {error && <p role="alert" className="text-[13px] text-[#e53e3e]">{error}</p>}
      {!data && !error && !unavailable && <p className="text-[13px] text-brand-gray-400">Loading…</p>}

      {data && (
        <div className="surface p-6">
          {rows.length === 0 ? (
            <EmptyState title="No contributions found" />
          ) : (
            <div className="relative overflow-x-auto">
              <table className="grid-table">
                <thead>
                  <tr>
                    {['Date', 'Fund', 'Amount', 'Status', ''].map((heading, index) => (
                      <th key={index} scope="col" >
                        {heading || <span className="sr-only">Details</span>}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.id} >
                      <td>{row.createdAt ? new Date(row.createdAt).toLocaleDateString() : '—'}</td>
                      <td>{row.fund || '—'}</td>
                      <td>{formatMoney(row.amount, row.currency)}</td>
                      <td>{row.status.replaceAll('_', ' ')}</td>
                      <td>
                        <button type="button" className="font-medium text-brand-blue" onClick={() => setSelected(row)}>View</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <Pager
            page={page}
            size={size}
            totalPages={data.totalPages}
            totalElements={data.totalElements}
            onPage={setPage}
            onSize={setSize}
          />
        </div>
      )}

      {selected && (
        <DetailsDialog title="Contribution details" onClose={() => setSelected(null)}>
          <DetailList
            rows={[
              ['Reference', selected.id],
              ['Contributor', selected.contributor],
              ['Email', selected.email],
              ['Campus', selected.campus],
              ['Fund', selected.fund],
              ['Amount', formatMoney(selected.amount, selected.currency)],
              ['Status', selected.status],
              ['Source', selected.source],
              ['Received', selected.receivedAt ? new Date(selected.receivedAt).toLocaleString() : undefined],
              ['Note', selected.note],
            ]}
          />
        </DetailsDialog>
      )}
    </div>
  );
}

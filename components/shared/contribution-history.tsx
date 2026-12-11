'use client';

import { useEffect, useState } from 'react';
import { DetailList, DetailsDialog } from '@/components/shared/details-dialog';
import { Pager } from '@/components/shared/pager';
import { UnavailableNotice, isUnavailableError } from '@/components/shared/unavailable-notice';
import { api } from '@/lib/api/client';
import { formatMoney } from '@/lib/utils';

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
        <h1 className="text-[26px] font-bold lg:text-[32px]">
          {memberId ? 'Member contribution history' : 'My contributions'}
        </h1>
        <p className="mt-1 text-[14px] text-brand-gray-500">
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
        <div className="rounded-[14px] bg-white p-6">
          {rows.length === 0 ? (
            <p className="py-8 text-center text-[13px] text-brand-gray-500">No contributions found.</p>
          ) : (
            <div className="relative overflow-x-auto">
              <table className="w-full text-left text-[13px]">
                <thead>
                  <tr className="border-b border-[#eee] text-[12px] text-brand-gray-500">
                    {['Date', 'Fund', 'Amount', 'Status', ''].map((heading, index) => (
                      <th key={index} scope="col" className="py-2 pr-3 font-medium">
                        {heading || <span className="sr-only">Details</span>}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.id} className="border-b border-[#f3f3f3]">
                      <td className="py-3 pr-3">{row.createdAt ? new Date(row.createdAt).toLocaleDateString() : '—'}</td>
                      <td className="py-3 pr-3">{row.fund || '—'}</td>
                      <td className="py-3 pr-3">{formatMoney(row.amount, row.currency)}</td>
                      <td className="py-3 pr-3">{row.status.replaceAll('_', ' ')}</td>
                      <td className="py-3">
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

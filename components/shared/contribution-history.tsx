'use client';

import * as Dialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { UnavailableNotice, isUnavailableError } from '@/components/shared/unavailable-notice';
import { api } from '@/lib/api/client';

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

const BUTTON = 'rounded-[8px] border border-[#ddd] bg-white px-3 py-1.5 text-[13px] font-medium hover:bg-[#f5f5f5] disabled:opacity-50';

function money(row: Contribution): string {
  try {
    return new Intl.NumberFormat(undefined, { style: 'currency', currency: row.currency }).format(row.amount);
  } catch {
    return `${row.currency} ${row.amount}`;
  }
}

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
          The platform API running on this server does not include contribution records.
        </UnavailableNotice>
      )}
      {error && <p role="alert" className="text-[13px] text-[#e53e3e]">{error}</p>}
      {!data && !error && !unavailable && <p className="text-[13px] text-brand-gray-400">Loading…</p>}

      {data && (
        <div className="rounded-[14px] bg-white p-6">
          {rows.length === 0 ? (
            <p className="py-8 text-center text-[13px] text-brand-gray-500">No contributions found.</p>
          ) : (
            <div className="overflow-x-auto">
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
                      <td className="py-3 pr-3">{money(row)}</td>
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
          <div className="mt-4 flex flex-wrap items-center justify-end gap-3 text-[13px]">
            <span>{data.totalElements} records</span>
            <label className="flex items-center gap-2">
              Rows per page
              <select
                value={size}
                onChange={(e) => { setPage(0); setSize(Number(e.target.value)); }}
                className="h-[34px] rounded-[8px] border border-[#ddd] bg-white px-2"
              >
                {[10, 20, 50].map((value) => <option key={value} value={value}>{value}</option>)}
              </select>
            </label>
            <button type="button" className={BUTTON} disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</button>
            <span>Page {page + 1}</span>
            <button type="button" className={BUTTON} disabled={page + 1 >= data.totalPages} onClick={() => setPage(page + 1)}>Next</button>
          </div>
        </div>
      )}

      {selected && (
        <Dialog.Root open onOpenChange={(open) => { if (!open) setSelected(null); }}>
          <Dialog.Portal>
            <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40" />
            <Dialog.Content className="fixed top-1/2 left-1/2 z-50 max-h-[85vh] w-[94%] max-w-[520px] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-[16px] bg-white p-6">
              <div className="flex items-start justify-between">
                <Dialog.Title className="text-[18px] font-bold">Contribution details</Dialog.Title>
                <Dialog.Close aria-label="Close">
                  <span className="flex size-8 items-center justify-center rounded-full border border-[#ddd]"><X className="size-4" /></span>
                </Dialog.Close>
              </div>
              <Dialog.Description className="sr-only">Details of the selected contribution</Dialog.Description>
              <dl className="mt-4 grid gap-3 text-[13px]">
                {([
                  ['Reference', selected.id],
                  ['Contributor', selected.contributor],
                  ['Email', selected.email],
                  ['Campus', selected.campus],
                  ['Fund', selected.fund],
                  ['Amount', money(selected)],
                  ['Status', selected.status],
                  ['Source', selected.source],
                  ['Received', selected.receivedAt ? new Date(selected.receivedAt).toLocaleString() : undefined],
                  ['Note', selected.note],
                ] as const).map(([label, value]) => (
                  <div key={label} className="grid grid-cols-[110px_1fr] gap-3">
                    <dt className="text-brand-gray-500">{label}</dt>
                    <dd className="break-words">{value || '—'}</dd>
                  </div>
                ))}
              </dl>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
      )}
    </div>
  );
}

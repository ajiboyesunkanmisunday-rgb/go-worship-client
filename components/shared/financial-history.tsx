'use client';

import { useCallback, useEffect, useState } from 'react';
import { UnavailableNotice, isUnavailableError } from '@/components/shared/unavailable-notice';
import { api } from '@/lib/api/client';
import { HISTORY_BUTTON as BUTTON, HistoryExport } from '@/components/shared/history-export';

type HistoryResponse = {
  title?: string;
  columns: string[];
  rows: { content: string[][]; totalElements: number; totalPages: number };
};

export type HistoryScope = 'system' | 'tenant' | 'customer';
export type TenantFocus = { id: string; name: string };

/** Member accounts use the first address; guest sign-ins are refused there and use the second. */
const PATHS: Record<Exclude<HistoryScope, 'system'>, string[]> = {
  tenant: ['/tenant/billing/subscription/history'],
  customer: ['/customer/payments/contributions', '/guest/contributions'],
};

const POSITIVE_STATUS = ['ACTIVE', 'PAID', 'RECEIVED'];

function formatCell(column: string, value: string): string {
  if (!value) return '—';
  if (/^\d{4}-\d\d-\d\dT/.test(value) && Number.isFinite(Date.parse(value))) {
    return new Date(value).toLocaleString();
  }
  return column === 'Status' ? value.replaceAll('_', ' ') : value;
}

type Props =
  | { scope: 'system'; tenant: TenantFocus }
  | { scope: Exclude<HistoryScope, 'system'>; tenant?: never };

/** Paged history table with CSV and PDF export. The system scope shows one tenant's history. */
export function FinancialHistory({ scope, tenant }: Props) {
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(20);
  const [data, setData] = useState<HistoryResponse | null>(null);
  const [error, setError] = useState('');
  const [unavailable, setUnavailable] = useState(false);
  const [reload, setReload] = useState(0);
  const [candidateIndex, setCandidateIndex] = useState(0);

  const path =
    scope === 'system'
      ? `/system/subscriptions/tenant/${encodeURIComponent(tenant.id)}/history`
      : PATHS[scope][candidateIndex];
  const title = scope === 'customer' ? 'My contributions' : 'Subscription history';
  const description =
    scope === 'system'
      ? tenant.name
      : scope === 'tenant'
        ? 'Review billing periods, invoice status and payment dates.'
        : 'Review contributions recorded for your account.';

  const columns = data?.columns ?? [];

  const load = useCallback(() => {
    const controller = new AbortController();
    setData(null);
    setError('');
    api
      .get<HistoryResponse>(`${path}?page=${page}&size=${pageSize}`, { signal: controller.signal })
      .then((result) => {
        if (!controller.signal.aborted) setData(result);
      })
      .catch((e: unknown) => {
        if (controller.signal.aborted) return;
        if (scope !== 'system' && isUnavailableError(e) && candidateIndex + 1 < PATHS[scope].length) {
          setCandidateIndex(candidateIndex + 1);
          return;
        }
        if (isUnavailableError(e)) setUnavailable(true);
        else setError(e instanceof Error ? e.message : 'Could not load the history.');
      });
    return () => controller.abort();
  }, [path, page, pageSize, candidateIndex, scope]);

  useEffect(() => load(), [load, reload]);

  const rows = data?.rows.content ?? [];

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-[26px] font-bold lg:text-[32px]">{title}</h1>
          <p className="mt-1 text-[14px] text-brand-gray-500">{description}</p>
        </div>
        {!unavailable && <HistoryExport path={path} title={title} disabled={!data} />}
      </div>

      {unavailable && (
        <UnavailableNotice title="History is not available yet">
          This history is not available for your account yet, so it cannot be shown or exported.
        </UnavailableNotice>
      )}
      {error && (
        <div role="alert" className="flex items-center gap-3 text-[13px] text-[#e53e3e]">
          {error}
          <button type="button" className={BUTTON} onClick={() => setReload((value) => value + 1)}>Retry</button>
        </div>
      )}
      {!data && !error && !unavailable && <p className="text-[13px] text-brand-gray-400">Loading…</p>}

      {data && (
        <div className="rounded-[14px] bg-white p-6">
          {rows.length === 0 ? (
            <p className="py-8 text-center text-[13px] text-brand-gray-500">No records are available.</p>
          ) : (
            <div className="relative overflow-x-auto">
              <table aria-label={title} className="w-full text-left text-[13px]">
                <thead>
                  <tr className="border-b border-[#eee] text-[12px] text-brand-gray-500">
                    {columns.map((column) => <th key={column} scope="col" className="py-2 pr-3 font-medium">{column}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, rowIndex) => (
                    <tr key={`${row[0] ?? ''}-${rowIndex}`} className="border-b border-[#f3f3f3]">
                      {columns.map((column, index) => (
                        <td key={column} className="py-3 pr-3">
                          {column === 'Status' ? (
                            <span className={POSITIVE_STATUS.includes(row[index]) ? 'font-medium text-[#22a45d]' : ''}>
                              {formatCell(column, row[index])}
                            </span>
                          ) : (
                            formatCell(column, row[index])
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="mt-4 flex flex-wrap items-center justify-end gap-3 text-[13px]">
            <span>{data.rows.totalElements} records</span>
            {scope === 'system' && (
              <label className="flex items-center gap-2">
                Rows per page
                <select
                  value={pageSize}
                  onChange={(e) => { setPage(0); setPageSize(Number(e.target.value)); }}
                  className="h-[34px] rounded-[8px] border border-[#ddd] bg-white px-2"
                >
                  {[10, 20, 50].map((size) => <option key={size} value={size}>{size}</option>)}
                </select>
              </label>
            )}
            <button type="button" className={BUTTON} disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</button>
            <span>Page {page + 1}</span>
            <button type="button" className={BUTTON} disabled={page + 1 >= data.rows.totalPages} onClick={() => setPage(page + 1)}>Next</button>
          </div>
        </div>
      )}
    </div>
  );
}

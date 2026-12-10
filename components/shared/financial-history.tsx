'use client';

import { useCallback, useEffect, useState } from 'react';
import { UnavailableNotice, isUnavailableError } from '@/components/shared/unavailable-notice';
import { api } from '@/lib/api/client';
import { apiUrl } from '@/lib/api/config';

type HistoryResponse = {
  title?: string;
  columns: string[];
  rows: { content: string[][]; totalElements: number; totalPages: number };
};

export type HistoryScope = 'system' | 'tenant' | 'customer';
type ExportFormat = 'csv' | 'pdf';
type TenantFocus = { id: string; name: string };

/** Member accounts use the first address; guest sign-ins are refused there and use the second. */
const PATHS: Record<HistoryScope, string[]> = {
  system: ['/system/subscriptions/history'],
  tenant: ['/tenant/billing/subscription/history'],
  customer: ['/customer/payments/contributions', '/guest/contributions'],
};

const POSITIVE_STATUS = ['ACTIVE', 'PAID', 'RECEIVED'];

function formatCell(column: string, value: string, dateOnly: boolean): string {
  if (!value) return '—';
  if (/^\d{4}-\d\d-\d\dT/.test(value) && Number.isFinite(Date.parse(value))) {
    return dateOnly ? new Date(value).toLocaleDateString() : new Date(value).toLocaleString();
  }
  return column === 'Status' ? value.replaceAll('_', ' ') : value;
}

const BUTTON = 'rounded-[8px] border border-[#ddd] bg-white px-3 py-1.5 text-[13px] font-medium hover:bg-[#f5f5f5] disabled:opacity-50';

/**
 * Paged history table with CSV and PDF export. The system scope lists every
 * tenant's current billing period and opens one tenant's history on request.
 */
export function FinancialHistory({ scope }: { scope: HistoryScope }) {
  const [tenant, setTenant] = useState<TenantFocus | null>(null);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(20);
  const [data, setData] = useState<HistoryResponse | null>(null);
  const [error, setError] = useState('');
  const [unavailable, setUnavailable] = useState(false);
  const [exportError, setExportError] = useState('');
  const [exporting, setExporting] = useState<ExportFormat | null>(null);
  const [reload, setReload] = useState(0);
  const [candidateIndex, setCandidateIndex] = useState(0);

  const catalog = scope === 'system' && !tenant;
  const path =
    scope === 'system' && tenant
      ? `/system/subscriptions/tenant/${encodeURIComponent(tenant.id)}/history`
      : PATHS[scope][candidateIndex];
  const title = catalog
    ? 'Tenant subscriptions'
    : scope === 'customer'
      ? 'My contributions'
      : 'Subscription history';
  const description = catalog
    ? 'Review current billing periods and open a tenant’s subscription history.'
    : tenant
      ? tenant.name
      : scope === 'tenant'
        ? 'Review billing periods, invoice status and payment dates.'
        : 'Review contributions recorded for your account.';

  const columns = (data?.columns ?? [])
    .map((column, index) => ({ column, index }))
    .filter(({ column }) => !catalog || column !== 'Tenant ID');

  const load = useCallback(() => {
    const controller = new AbortController();
    setData(null);
    setError('');
    setExportError('');
    api
      .get<HistoryResponse>(`${path}?page=${page}&size=${pageSize}`, { signal: controller.signal })
      .then((result) => {
        if (!controller.signal.aborted) setData(result);
      })
      .catch((e: unknown) => {
        if (controller.signal.aborted) return;
        if (isUnavailableError(e) && candidateIndex + 1 < PATHS[scope].length) {
          setCandidateIndex(candidateIndex + 1);
          return;
        }
        if (isUnavailableError(e)) setUnavailable(true);
        else setError(e instanceof Error ? e.message : 'Could not load the history.');
      });
    return () => controller.abort();
  }, [path, page, pageSize, candidateIndex, scope]);

  useEffect(() => load(), [load, reload]);

  async function download(format: ExportFormat) {
    setExporting(format);
    setExportError('');
    try {
      const res = await fetch(apiUrl(`${path}?format=${format}`), { credentials: 'same-origin' });
      if (!res.ok) throw new Error(`The report could not be prepared (${res.status}).`);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${title.toLowerCase().replaceAll(' ', '-')}.${format}`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) {
      setExportError(e instanceof Error ? e.message : 'Could not download this report.');
    } finally {
      setExporting(null);
    }
  }

  const rows = data?.rows.content ?? [];

  return (
    <div className="flex flex-col gap-5">
      {tenant && (
        <div>
          <button type="button" className={BUTTON} disabled={exporting !== null} onClick={() => { setTenant(null); setPage(0); }}>
            Back to tenant subscriptions
          </button>
        </div>
      )}

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-[26px] font-bold lg:text-[32px]">{title}</h1>
          <p className="mt-1 text-[14px] text-brand-gray-500">{description}</p>
        </div>
        {!unavailable && (
          <div className="flex gap-2" aria-label="Export all records">
            <button type="button" className={BUTTON} disabled={!data || exporting !== null} onClick={() => void download('csv')}>
              {exporting === 'csv' ? 'Preparing CSV…' : 'Download CSV'}
            </button>
            <button type="button" className={BUTTON} disabled={!data || exporting !== null} onClick={() => void download('pdf')}>
              {exporting === 'pdf' ? 'Preparing PDF…' : 'Download PDF'}
            </button>
          </div>
        )}
      </div>

      {unavailable && (
        <UnavailableNotice title="History is not available yet">
          The platform API running on this server does not include this history, so it cannot be shown or exported.
        </UnavailableNotice>
      )}
      {error && (
        <div role="alert" className="flex items-center gap-3 text-[13px] text-[#e53e3e]">
          {error}
          <button type="button" className={BUTTON} onClick={() => setReload((value) => value + 1)}>Retry</button>
        </div>
      )}
      {exportError && <p role="alert" className="text-[13px] text-[#e53e3e]">{exportError}</p>}
      {!data && !error && !unavailable && <p className="text-[13px] text-brand-gray-400">Loading…</p>}

      {data && (
        <div className="rounded-[14px] bg-white p-6">
          {rows.length === 0 ? (
            <p className="py-8 text-center text-[13px] text-brand-gray-500">No records are available.</p>
          ) : (
            <div className="overflow-x-auto">
              <table aria-label={title} className="w-full text-left text-[13px]">
                <thead>
                  <tr className="border-b border-[#eee] text-[12px] text-brand-gray-500">
                    {columns.map(({ column }) => <th key={column} scope="col" className="py-2 pr-3 font-medium">{column}</th>)}
                    {catalog && <th scope="col" className="py-2 font-medium"><span className="sr-only">Actions</span></th>}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, rowIndex) => (
                    <tr key={`${row[catalog ? 1 : 0] ?? ''}-${rowIndex}`} className="border-b border-[#f3f3f3]">
                      {columns.map(({ column, index }) => (
                        <td key={column} className="py-3 pr-3">
                          {column === 'Status' ? (
                            <span className={POSITIVE_STATUS.includes(row[index]) ? 'font-medium text-[#22a45d]' : ''}>
                              {formatCell(column, row[index], catalog)}
                            </span>
                          ) : (
                            formatCell(column, row[index], catalog)
                          )}
                        </td>
                      ))}
                      {catalog && (
                        <td className="py-3">
                          <button
                            type="button"
                            aria-label={`View history for ${row[0] || 'Unnamed tenant'}`}
                            disabled={exporting !== null}
                            className="font-medium text-brand-blue"
                            onClick={() => { setTenant({ id: row[1], name: row[0] || 'Unnamed tenant' }); setPage(0); }}
                          >
                            View history
                          </button>
                        </td>
                      )}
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

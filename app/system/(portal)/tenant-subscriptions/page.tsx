'use client';

import { cn } from '@/lib/utils';
import { Layers, RefreshCw, ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  getSystemSubscriptions,
  getSystemTenants,
  type SystemSubscription,
} from '@/lib/api/system';
import { UnavailableNotice, isUnavailableError } from '@/components/shared/unavailable-notice';
import { LoadError } from '@/components/shared/load-error';
import { FinancialHistory, type TenantFocus } from '@/components/shared/financial-history';
import { HISTORY_BUTTON, HistoryExport } from '@/components/shared/history-export';

type SubRow = {
  id: string;
  tenantId: string;
  tenantName: string;
  status: string;
  inTrial: boolean;
  autoRenew: boolean;
  currentPeriodEnd?: string;
  nextBillingAt?: string;
};

const STATUS_TABS = ['All', 'ACTIVE', 'TRIALING', 'PAST_DUE', 'SUSPENDED', 'EXPIRED'];

const STATUS_CLS: Record<string, string> = {
  ACTIVE:    'bg-[#eafaf0] text-[#22a45d]',
  TRIALING:  'bg-brand-blue/10 text-brand-blue',
  PAST_DUE:  'bg-[#fff4e5] text-[#ff8d28]',
  SUSPENDED: 'bg-[#fde8e8] text-[#eb0000]',
  EXPIRED:   'bg-[#f2f2f2] text-brand-gray-500',
  CANCELED:  'bg-[#f2f2f2] text-brand-gray-500',
};

function StatusBadge({ status }: { status: string }) {
  const cls = STATUS_CLS[status] ?? 'bg-[#f2f2f2] text-brand-gray-500';
  return (
    <span className={cn('rounded-full px-2.5 py-1 text-[11px] font-medium capitalize', cls)}>
      {status.toLowerCase().replace(/_/g, ' ')}
    </span>
  );
}

function fmtDate(iso?: string) {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleDateString('en-US', {
      month: 'short', day: 'numeric', year: 'numeric',
    });
  } catch { return iso; }
}

export default function TenantSubscriptionsPage() {
  const [rows, setRows] = useState<SubRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [failure, setFailure] = useState<'unavailable' | 'failed' | null>(null);
  const [filter, setFilter] = useState('All');
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [opened, setOpened] = useState<TenantFocus | null>(null);

  const load = (p: number, f: string) => {
    const status = f === 'All' ? undefined : f;
    Promise.all([
      getSystemSubscriptions(p, 25, status),
      getSystemTenants(0, 200),
    ])
      .then(([res, tenants]) => {
        const tenantMap: Record<string, string> = {};
        for (const t of tenants) {
          if (t.id) tenantMap[t.id] = t.name ?? t.slug ?? t.id;
        }
        setTotalPages(res.totalPages ?? 1);
        setRows(
          (res.content ?? []).map((s: SystemSubscription) => ({
            id: String(s.id ?? s.tenantId ?? ''),
            tenantId: String(s.tenantId ?? ''),
            tenantName: s.tenantId ? (tenantMap[s.tenantId] ?? s.tenantId) : '—',
            status: String(s.status ?? 'UNKNOWN').toUpperCase(),
            inTrial: !!s.inTrial,
            autoRenew: !!s.autoRenewEnabled,
            currentPeriodEnd: s.currentPeriodEnd,
            nextBillingAt: s.nextBillingAt,
          }))
        );
      })
      .catch((err: unknown) => setFailure(isUnavailableError(err) ? 'unavailable' : 'failed'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(0, filter); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const reload = (p: number, f: string) => {
    setLoading(true);
    setFailure(null);
    load(p, f);
  };

  const changeFilter = (f: string) => {
    setFilter(f);
    setPage(0);
    reload(0, f);
  };

  const changePage = (delta: number) => {
    const next = page + delta;
    if (next < 0 || next >= totalPages) return;
    setPage(next);
    reload(next, filter);
  };

  if (opened) {
    return (
      <div className="flex flex-col gap-5">
        <div>
          <button type="button" className={HISTORY_BUTTON} onClick={() => setOpened(null)}>
            Back to tenant subscriptions
          </button>
        </div>
        <FinancialHistory key={opened.id} scope="system" tenant={opened} />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-4">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-[10px] bg-brand-blue/10">
            <Layers className="size-5 text-brand-blue" />
          </span>
          <div>
            <h1 className="text-[26px] font-bold lg:text-[32px]">Tenant subscriptions</h1>
            <p className="mt-1 text-[14px] text-brand-gray-500">
              Review current billing periods and open a tenant’s subscription history.
            </p>
          </div>
        </div>
        <HistoryExport path="/system/subscriptions/history" title="Tenant subscriptions" />
      </div>

      <div className="rounded-[14px] bg-white p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1 rounded-[8px] border border-[#e5e5e5] p-0.5">
            {STATUS_TABS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => changeFilter(s)}
                className={cn(
                  'rounded-[6px] px-3 py-1 text-[12px] font-medium capitalize transition-colors',
                  filter === s
                    ? 'bg-brand-blue text-white'
                    : 'text-brand-gray-500 hover:text-black'
                )}
              >
                {s === 'All' ? 'All' : s.toLowerCase().replace(/_/g, ' ')}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => reload(page, filter)}
            className="flex items-center gap-1.5 rounded-[8px] border border-[#e5e5e5] px-3 py-1.5 text-[13px] text-brand-gray-500 hover:text-black"
          >
            <RefreshCw className="size-3.5" />
            Refresh
          </button>
        </div>

        {loading ? (
          <p className="py-10 text-center text-[13px] text-brand-gray-400">Loading…</p>
        ) : failure === 'unavailable' ? (
          <UnavailableNotice title="Subscriptions are not available">
            The platform did not provide the subscription list, so none can be shown here.
          </UnavailableNotice>
        ) : failure === 'failed' ? (
          <LoadError message="Subscriptions could not be loaded." onRetry={() => reload(page, filter)} />
        ) : rows.length === 0 ? (
          <p className="py-10 text-center text-[13px] text-brand-gray-400">No subscriptions found.</p>
        ) : (
          <>
            <div className="relative overflow-x-auto">
              <table className="w-full text-left text-[13px]">
                <thead>
                  <tr className="border-b border-[#f0f0f0] text-[11px] font-semibold uppercase tracking-wide text-brand-gray-400">
                    <th className="pb-3 pr-4">Tenant</th>
                    <th className="pb-3 pr-4">Status</th>
                    <th className="pb-3 pr-4">Trial</th>
                    <th className="pb-3 pr-4">Auto-renew</th>
                    <th className="pb-3 pr-4">Period ends</th>
                    <th className="pb-3 pr-4">Next billing</th>
                    <th className="pb-3"><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f5f5f5]">
                  {rows.map((row) => (
                    <tr key={row.id} className="hover:bg-[#fafafa]">
                      <td className="py-3 pr-4 font-medium text-[#1a1a1a]">{row.tenantName}</td>
                      <td className="py-3 pr-4"><StatusBadge status={row.status} /></td>
                      <td className="py-3 pr-4 text-brand-gray-500">{row.inTrial ? 'Yes' : 'No'}</td>
                      <td className="py-3 pr-4 text-brand-gray-500">{row.autoRenew ? 'Yes' : 'No'}</td>
                      <td className="py-3 pr-4 text-brand-gray-500">{fmtDate(row.currentPeriodEnd)}</td>
                      <td className="py-3 pr-4 text-brand-gray-500">{fmtDate(row.nextBillingAt)}</td>
                      <td className="py-3">
                        {row.tenantId && (
                          <button
                            type="button"
                            aria-label={`View history for ${row.tenantName}`}
                            className="whitespace-nowrap font-medium text-brand-blue"
                            onClick={() => setOpened({ id: row.tenantId, name: row.tenantName })}
                          >
                            View history
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div className="mt-4 flex items-center justify-between gap-3">
                <span className="text-[12px] text-brand-gray-400">
                  Page {page + 1} of {totalPages}
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => changePage(-1)}
                    disabled={page === 0}
                    className="flex size-8 items-center justify-center rounded-[6px] border border-[#e5e5e5] text-brand-gray-500 hover:text-black disabled:opacity-40"
                  >
                    <ChevronLeft className="size-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => changePage(1)}
                    disabled={page >= totalPages - 1}
                    className="flex size-8 items-center justify-center rounded-[6px] border border-[#e5e5e5] text-brand-gray-500 hover:text-black disabled:opacity-40"
                  >
                    <ChevronRight className="size-4" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

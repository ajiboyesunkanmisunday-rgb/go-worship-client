'use client';

import { HeadlineCard, type Tone } from '@/components/shared/dashboard-layout';
import { LoadError } from '@/components/shared/load-error';
import { SmartTable, type SmartRow } from '@/components/shared/smart-table';
import { PlanCard } from '@/components/system/plan-card';
import { cn } from '@/lib/utils';
import { Check, Plus, X } from 'lucide-react';
import Link from 'next/link';
import React, { useState } from 'react';
import {
  getSystemBillingPlans,
  getSystemSubscriptionOverview,
  getSystemTenantSubscription,
  getSystemTenantSubscriptionLifecycle,
  getSystemTenants,
  type SystemSubscription,
} from '@/lib/api/system';
import { useLoad } from '@/lib/api/use-load';
import { mostUsedPlan } from '@/lib/plan-view';
import * as Dialog from '@radix-ui/react-dialog';
import { toast } from 'sonner';

const TABS = ['Plans', 'Features', 'Subscriptions'];

const COUNTS: { status: string; label: string; tone: Tone }[] = [
  { status: 'ACTIVE', label: 'Active subscriptions', tone: 'grey' },
  { status: 'TRIALING', label: 'On free trial', tone: 'mint' },
  { status: 'PAST_DUE', label: 'Past due', tone: 'teal' },
];

type SubRow = { tenantId: string; tenantName: string };

const STATUS_DOT: Record<string, string> = {
  ACTIVE: 'text-[#1c7c46]',
  TRIALING: 'text-brand-blue',
  PAST_DUE: 'text-[#b45f00]',
  SUSPENDED: 'text-[#c40000]',
};

const statusName = (status: string) => {
  const words = status.toLowerCase().replace(/_/g, ' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
};

function SubStatus({ status }: { status: string }) {
  const code = status.toUpperCase();
  return (
    <span className={cn('flex items-center gap-1.5 whitespace-nowrap', STATUS_DOT[code] ?? 'text-brand-gray-500')}>
      <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
      {statusName(code)}
    </span>
  );
}

function fmtDate(iso?: string) {
  if (!iso) return '—';
  try { return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }); }
  catch { return iso; }
}

const loadPlans = () => getSystemBillingPlans().then((plans) => plans.filter((plan) => plan.name));

const loadSubscriptions = () =>
  Promise.all([getSystemSubscriptionOverview(), getSystemTenants(0, 200)]).then(([overview, tenants]) => ({
    ...overview,
    tenantNames: Object.fromEntries(tenants.map((t) => [t.id, t.name ?? t.slug ?? t.id])) as Record<string, string>,
  }));

/** System → Plans & Billing (Figma 723:30814, 728:31433). */
export default function SystemPlansPage() {
  const [tab, setTab] = useState(0);
  const plans = useLoad(loadPlans);
  const subscriptions = useLoad(loadSubscriptions);
  const [subSelected, setSubSelected] = useState<SubRow | null>(null);
  const [subDetail, setSubDetail] = useState<SystemSubscription | null>(null);
  const [subLifecycle, setSubLifecycle] = useState<Record<string, unknown>[] | null>(null);
  const [subDetailLoading, setSubDetailLoading] = useState(false);

  const planList = plans.data ?? [];
  const mostUsed = mostUsedPlan(subscriptions.data?.subscriptions ?? []);
  const subs = subscriptions.data?.subscriptions ?? [];

  const subRows: SmartRow[] = subs.map((s) => {
    const tenantId = String(s.tenantId ?? '');
    const tenantName = subscriptions.data?.tenantNames[tenantId] ?? (tenantId || '—');
    const status = String(s.status ?? 'UNKNOWN').toUpperCase();
    const plan = s.planName ?? s.planCode ?? '—';
    const trial = s.inTrial ? 'Yes' : 'No';
    const renews = s.autoRenewEnabled ? 'On' : 'Off';
    return {
      group: statusName(status),
      text: [tenantName, plan, statusName(status), trial, renews, fmtDate(s.currentPeriodEnd), fmtDate(s.nextBillingAt)],
      cells: [
        <span key="church" className="font-medium">{tenantName}</span>,
        plan,
        <SubStatus key="status" status={status} />,
        trial,
        renews,
        fmtDate(s.currentPeriodEnd),
        fmtDate(s.nextBillingAt),
        <button
          key="view"
          type="button"
          aria-label={`View history for ${tenantName}`}
          onClick={() => openSubDetail({ tenantId, tenantName })}
          className="whitespace-nowrap font-medium text-brand-blue"
        >
          View
        </button>,
      ],
    };
  });

  function openSubDetail(row: SubRow) {
    setSubSelected(row);
    setSubDetail(null);
    setSubLifecycle(null);
    setSubDetailLoading(true);
    Promise.all([
      getSystemTenantSubscription(row.tenantId),
      getSystemTenantSubscriptionLifecycle(row.tenantId),
    ])
      .then(([sub, lc]) => {
        setSubDetail(sub);
        const lcArr = Array.isArray(lc) ? (lc as Record<string, unknown>[])
          : Array.isArray((lc as Record<string, unknown>)?.['content'])
            ? ((lc as Record<string, unknown>)['content'] as Record<string, unknown>[])
            : lc ? [lc as Record<string, unknown>] : [];
        setSubLifecycle(lcArr);
      })
      .catch(() => { toast.error('Could not load subscription detail.'); })
      .finally(() => setSubDetailLoading(false));
  }

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-[28px] font-semibold lg:text-[32px]">Plans &amp; Billing</h1>
        <p className="mt-1 text-[16px] font-light text-[#3e3e3e]">Manage subscription plans and billing</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3 xl:max-w-[1000px]">
        {COUNTS.map(({ status, label, tone }) => (
          <HeadlineCard
            key={status}
            label={label}
            value={subscriptions.data ? String(subscriptions.data.byStatus[status]) : '—'}
            caption={subscriptions.data && `of ${subscriptions.data.total} subscriptions`}
            tone={tone}
          />
        ))}
      </div>
      <p className="-mt-2 text-[12px] text-brand-gray-500">
        Revenue and payment amounts are not reported for the platform.
      </p>

      <div className="rounded-[14px] bg-white p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-1 rounded-[14px] bg-[#f5f5f5] p-1.5 text-[12px]">
            {TABS.map((t, i) => (
              <button
                key={t}
                type="button"
                aria-pressed={i === tab}
                onClick={() => setTab(i)}
                className={cn(
                  'rounded-[14px] px-4 py-2 sm:px-7',
                  i === tab ? 'bg-white font-bold text-brand-blue' : 'text-[#525252]'
                )}
              >
                {t}
              </button>
            ))}
          </div>

          <Link
            href="/system/plans/create"
            className="flex h-[51px] items-center gap-3 rounded-[12px] bg-[#34a853] px-4 text-[16px] font-semibold text-white no-underline transition-colors hover:bg-[#2c8f46]"
          >
            <span aria-hidden="true" className="flex size-7 items-center justify-center rounded-full bg-white text-[#34a853]">
              <Plus className="size-4" />
            </span>
            Add Plan
          </Link>
        </div>

        {tab === 2 ? (
          <div className="mt-6">
            {subscriptions.loading ? (
              <p role="status" className="py-10 text-center text-[13px] text-brand-gray-500">Loading subscriptions…</p>
            ) : subscriptions.failed ? (
              <LoadError message="Subscriptions could not be loaded." onRetry={subscriptions.reload} />
            ) : (
              <>
                <SmartTable
                  title="Subscriptions"
                  headers={['Church', 'Plan', 'Status', 'Trial', 'Auto-renew', 'End date', 'Next billing', 'Action']}
                  csvHeaders={['Church', 'Plan', 'Status', 'Trial', 'Auto-renew', 'End date', 'Next billing']}
                  rows={subRows}
                  filterOptions={[...new Set(subRows.map((row) => row.group!))]}
                  filterAll="All statuses"
                  itemName="subscription"
                  className="bg-[#f8fbff] p-4 sm:p-6"
                  headerRowClassName="bg-brand-blue text-white"
                  tableClassName="min-w-[860px] border-separate border-spacing-y-2 [&_tbody_tr]:bg-white"
                />
                {subscriptions.data && subscriptions.data.total > subs.length && (
                  <p className="mt-2 text-[12px] text-brand-gray-500">
                    Showing {subs.length} of {subscriptions.data.total} subscriptions.
                  </p>
                )}
              </>
            )}
          </div>
        ) : plans.loading ? (
          <p role="status" className="py-8 text-center text-[13px] text-brand-gray-500">Loading plans…</p>
        ) : plans.failed ? (
          <LoadError className="mt-6" message="Subscription plans could not be loaded." onRetry={plans.reload} />
        ) : planList.length === 0 ? (
          <p className="py-8 text-center text-[13px] text-brand-gray-500">No subscription plans found.</p>
        ) : tab === 0 ? (
          <div className="mt-6 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {planList.map((plan) => (
              <PlanCard key={plan.id ?? plan.code} plan={plan} mostUsed={plan.id === mostUsed} />
            ))}
          </div>
        ) : planList.every((plan) => !plan.features?.length) ? (
          <p className="py-8 text-center text-[13px] text-brand-gray-500">No plan lists any features yet.</p>
        ) : (
          <div className="mt-6 overflow-x-auto">
            <table className="w-full min-w-[560px] border-collapse">
              <thead>
                <tr className="bg-[#f7f9fc] text-left text-[13px] text-[#333]">
                  <th className="rounded-l-[8px] px-3 py-3 font-medium">Feature</th>
                  {planList.map((p) => (
                    <th key={p.id} className="px-3 py-3 text-center font-medium last:rounded-r-[8px]">
                      {p.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[...new Set(planList.flatMap((p) => p.features ?? []))].map((f) => (
                  <tr key={f} className="border-t border-[#f2f2f2] text-[12px]">
                    <td className="px-3 py-3">{f}</td>
                    {planList.map((p) => (
                      <td key={p.id} className="px-3 py-3 text-center">
                        {p.features?.includes(f) ? (
                          <Check className="mx-auto size-4 text-[#34a853]" />
                        ) : (
                          <span className="text-brand-gray-400">—</span>
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Subscription detail modal */}
      <Dialog.Root open={!!subSelected} onOpenChange={(open) => { if (!open) setSubSelected(null); }}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm" />
          <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 rounded-[16px] bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-start justify-between gap-4">
              <Dialog.Title className="text-[17px] font-semibold text-[#111]">
                {subSelected?.tenantName ?? 'Subscription'}
              </Dialog.Title>
              <Dialog.Close className="flex size-7 shrink-0 items-center justify-center rounded-full bg-[#f2f2f2] text-[#333] hover:bg-[#e6e6e6]">
                <X className="size-4" />
              </Dialog.Close>
            </div>

            {subDetailLoading ? (
              <p className="py-6 text-center text-[13px] text-brand-gray-400">Loading…</p>
            ) : subDetail ? (
              <div className="flex flex-col gap-4">
                <div className="grid grid-cols-2 gap-3 text-[12px]">
                  {([
                    ['Status', <SubStatus key="s" status={subDetail.status ?? 'UNKNOWN'} />],
                    ['Trial', subDetail.inTrial ? 'Yes' : 'No'],
                    ['Auto-renew', subDetail.autoRenewEnabled ? 'Yes' : 'No'],
                    ['Period start', fmtDate(subDetail.currentPeriodStart)],
                    ['Period end', fmtDate(subDetail.currentPeriodEnd)],
                    ['Next billing', fmtDate(subDetail.nextBillingAt)],
                    ['Trial started', fmtDate(subDetail.trialStartedAt)],
                    ['Trial ends', fmtDate(subDetail.trialEndsAt)],
                    ['Past due at', fmtDate(subDetail.pastDueAt)],
                    ['Grace period ends', fmtDate(subDetail.gracePeriodEndsAt)],
                    ['Suspended at', fmtDate(subDetail.suspendedAt)],
                    ['Expired at', fmtDate(subDetail.expiredAt)],
                    ['Cancelled at', fmtDate(subDetail.canceledAt)],
                  ] as [string, React.ReactNode][]).map(([label, value]) => (
                    <div key={label} className="flex flex-col gap-0.5">
                      <span className="text-brand-gray-400">{label}</span>
                      <span className="font-medium text-[#333]">{value}</span>
                    </div>
                  ))}
                </div>

                {subLifecycle && subLifecycle.length > 0 && (
                  <div>
                    <p className="mb-2 text-[12px] font-semibold text-[#111]">Lifecycle events</p>
                    <div className="max-h-48 overflow-y-auto rounded-[8px] border border-[#f0f0f0]">
                      {subLifecycle.map((ev, i) => (
                        <div key={i} className="flex items-center justify-between border-b border-[#f0f0f0] px-3 py-2 last:border-0 text-[12px]">
                          <span className="font-medium text-[#333]">{String(ev['event'] ?? ev['type'] ?? ev['action'] ?? 'Event')}</span>
                          <span className="text-brand-gray-400">{fmtDate(String(ev['occurredAt'] ?? ev['createdAt'] ?? ev['timestamp'] ?? ''))}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <p className="py-6 text-center text-[13px] text-brand-gray-400">No subscription data.</p>
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}

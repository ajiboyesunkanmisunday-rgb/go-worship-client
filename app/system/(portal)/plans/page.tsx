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
  getSystemInvoiceHistory,
  getSystemSubscriptionOverview,
  getSystemTenantSubscription,
  getSystemTenantSubscriptionLifecycle,
  getSystemTenants,
  type SystemInvoice,
  type SystemSubscription,
} from '@/lib/api/system';
import { readableValue } from '@/lib/api/dashboard-display';
import { useLoad } from '@/lib/api/use-load';
import { invoiceDate, monthYear, monthYearOptions } from '@/lib/invoice-view';
import { mostUsedPlan, planPrice } from '@/lib/plan-view';
import * as Dialog from '@radix-ui/react-dialog';
import { toast } from 'sonner';
import { ListSkeleton } from '@/components/shared/list-skeleton';
import { EmptyState } from '@/components/shared/empty-state';

const TABS = ['Plans', 'Features', 'Subscriptions', 'Invoices'];

const COUNTS: { status: string; label: string; tone: Tone }[] = [
  { status: 'ACTIVE', label: 'Active subscriptions', tone: 'grey' },
  { status: 'TRIALING', label: 'On free trial', tone: 'mint' },
  { status: 'PAST_DUE', label: 'Past due', tone: 'teal' },
];

type SubRow = { tenantId: string; tenantName: string };

const STATUS_DOT: Record<string, string> = {
  ACTIVE: 'text-[#1c7c46]',
  PAID: 'text-[#1c7c46]',
  TRIALING: 'text-brand-blue',
  PENDING: 'text-brand-blue',
  ISSUED: 'text-brand-blue',
  PAST_DUE: 'text-[#b45f00]',
  OVERDUE: 'text-[#b45f00]',
  SUSPENDED: 'text-[#c40000]',
  FAILED: 'text-[#c40000]',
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

const loadInvoices = () =>
  Promise.all([getSystemInvoiceHistory(), getSystemTenants(0, 200)]).then(([history, tenants]) => ({
    ...history,
    tenantNames: Object.fromEntries(tenants.map((t) => [t.id, t.name ?? t.slug ?? t.id])) as Record<string, string>,
  }));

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
  const invoices = useLoad(loadInvoices);
  const [invoiceOpen, setInvoiceOpen] = useState<{ invoice: SystemInvoice; tenantName: string } | null>(null);
  const [subSelected, setSubSelected] = useState<SubRow | null>(null);
  const [subDetail, setSubDetail] = useState<SystemSubscription | null>(null);
  const [subState, setSubState] = useState<Record<string, unknown> | null>(null);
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
          aria-label={`History for ${tenantName}`}
          onClick={() => openSubDetail({ tenantId, tenantName })}
          className="whitespace-nowrap font-medium text-brand-blue"
        >
          History
        </button>,
      ],
    };
  });

  const autoRenewByTenant = new Map(subs.map((s) => [String(s.tenantId ?? ''), s.autoRenewEnabled ? 'On' : 'Off']));
  const invoiceList = invoices.data?.invoices ?? [];
  const invoiceMonths = monthYearOptions(invoiceList.map(invoiceDate));

  const invoiceRows: SmartRow[] = invoiceList.map((invoice) => {
    const tenantId = String(invoice.tenantId ?? '');
    const tenantName = invoices.data?.tenantNames[tenantId] ?? (tenantId || '—');
    const status = String(invoice.status ?? 'UNKNOWN').toUpperCase();
    const plan = invoice.planName ?? invoice.planNameSnapshot ?? '—';
    const amount = planPrice(invoice.amount, invoice.currency);
    const renews = autoRenewByTenant.get(tenantId) ?? '—';
    const number = invoice.invoiceNumber ?? invoice.id ?? '—';
    const start = fmtDate(invoice.billingPeriodStart);
    const end = fmtDate(invoice.billingPeriodEnd);
    return {
      group: monthYear(invoiceDate(invoice)),
      text: [number, tenantName, plan, amount, statusName(status), start, end, renews],
      cells: [
        number,
        <span key="church" className="font-medium">{tenantName}</span>,
        plan,
        amount,
        <SubStatus key="status" status={status} />,
        start,
        end,
        renews,
        <button
          key="view"
          type="button"
          aria-label={`View invoice ${number}`}
          onClick={() => setInvoiceOpen({ invoice, tenantName })}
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
    setSubState(null);
    setSubDetailLoading(true);
    Promise.all([
      getSystemTenantSubscription(row.tenantId),
      getSystemTenantSubscriptionLifecycle(row.tenantId),
    ])
      .then(([sub, state]) => {
        setSubDetail(sub);
        setSubState(state);
      })
      .catch(() => { toast.error('Could not load subscription detail.'); })
      .finally(() => setSubDetailLoading(false));
  }

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-page-title">Plans &amp; billing</h1>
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

      <div className="surface p-4 sm:p-6">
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

        {tab === 3 ? (
          <div className="mt-6">
            {invoices.loading ? (
              <p role="status" className="py-10 text-center text-[13px] text-brand-gray-500">Loading invoices…</p>
            ) : invoices.failed ? (
              <LoadError message="Invoices could not be loaded." onRetry={invoices.reload} />
            ) : invoiceList.length === 0 ? (
              <EmptyState title="No invoices yet" />
            ) : (
              <>
                <SmartTable
                  title="Invoices"
                  headers={['Invoice', 'Church', 'Plan', 'Amount', 'Status', 'Start date', 'End date', 'Auto-renew', 'Action']}
                  csvHeaders={['Invoice', 'Church', 'Plan', 'Amount', 'Status', 'Start date', 'End date', 'Auto-renew']}
                  rows={invoiceRows}
                  filterOptions={invoiceMonths}
                  filterAll="All months"
                  sortToggle
                  itemName="invoice"
                  tableClassName="min-w-[960px]"
                />
                {invoices.data && invoices.data.total > invoiceList.length && (
                  <p className="mt-2 text-[12px] text-brand-gray-500">
                    Showing the first {invoiceList.length} of {invoices.data.total} invoices.
                  </p>
                )}
              </>
            )}
          </div>
        ) : tab === 2 ? (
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
                  tableClassName="min-w-[860px]"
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
          <EmptyState title="No subscription plans found" />
        ) : tab === 0 ? (
          <div className="mt-6 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {planList.map((plan) => (
              <PlanCard key={plan.id ?? plan.code} plan={plan} mostUsed={plan.id === mostUsed} />
            ))}
          </div>
        ) : planList.every((plan) => !plan.features?.length) ? (
          <EmptyState title="No plan lists any features yet" />
        ) : (
          <div className="mt-6 overflow-x-auto">
            <table className="grid-table min-w-[560px]">
              <thead>
                <tr>
                  <th className="rounded-l-[8px]">Feature</th>
                  {planList.map((p) => (
                    <th key={p.id} className="text-center last:rounded-r-[8px]">
                      {p.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[...new Set(planList.flatMap((p) => p.features ?? []))].map((f) => (
                  <tr key={f} >
                    <td>{f}</td>
                    {planList.map((p) => (
                      <td key={p.id} className="text-center">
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

      {/* Invoice detail modal */}
      <Dialog.Root open={!!invoiceOpen} onOpenChange={(open) => { if (!open) setInvoiceOpen(null); }}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm" />
          <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 rounded-[16px] bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-start justify-between gap-4">
              <Dialog.Title className="text-[17px] font-semibold text-[#111]">
                Invoice {invoiceOpen?.invoice.invoiceNumber ?? ''}
              </Dialog.Title>
              <Dialog.Close
                aria-label="Close"
                className="flex size-7 shrink-0 items-center justify-center rounded-full bg-[#f2f2f2] text-[#333] hover:bg-[#e6e6e6]"
              >
                <X className="size-4" />
              </Dialog.Close>
            </div>
            {invoiceOpen && (
              <div className="grid grid-cols-2 gap-3 text-[12px]">
                {([
                  ['Church', invoiceOpen.tenantName],
                  ['Plan', invoiceOpen.invoice.planName ?? invoiceOpen.invoice.planNameSnapshot ?? '—'],
                  ['Status', <SubStatus key="s" status={invoiceOpen.invoice.status ?? 'UNKNOWN'} />],
                  ['Amount', planPrice(invoiceOpen.invoice.amount, invoiceOpen.invoice.currency)],
                  ['Subtotal', planPrice(invoiceOpen.invoice.subtotal, invoiceOpen.invoice.currency)],
                  ['Tax', planPrice(invoiceOpen.invoice.taxAmount, invoiceOpen.invoice.currency)],
                  ['Paid', planPrice(invoiceOpen.invoice.amountPaid, invoiceOpen.invoice.currency)],
                  ['Balance due', planPrice(invoiceOpen.invoice.balanceDue, invoiceOpen.invoice.currency)],
                  ['Issued', fmtDate(invoiceOpen.invoice.issuedAt)],
                  ['Due', fmtDate(invoiceOpen.invoice.dueAt)],
                  ['Paid on', fmtDate(invoiceOpen.invoice.paidAt)],
                  ['Period', `${fmtDate(invoiceOpen.invoice.billingPeriodStart)} to ${fmtDate(invoiceOpen.invoice.billingPeriodEnd)}`],
                ] as [string, React.ReactNode][]).map(([label, value]) => (
                  <div key={label} className="flex flex-col gap-0.5">
                    <span className="text-brand-gray-400">{label}</span>
                    <span className="font-medium text-[#333]">{value}</span>
                  </div>
                ))}
              </div>
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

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
              <ListSkeleton />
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
                    ...(subState?.accessMode ? [['Access', readableValue(String(subState.accessMode))]] : []),
                    ...(subState?.previousStatus && subState.previousStatus !== subState.currentStatus
                      ? [['Previous status', statusName(String(subState.previousStatus))]]
                      : []),
                  ] as [string, React.ReactNode][]).map(([label, value]) => (
                    <div key={label} className="flex flex-col gap-0.5">
                      <span className="text-brand-gray-400">{label}</span>
                      <span className="font-medium text-[#333]">{value}</span>
                    </div>
                  ))}
                </div>

              </div>
            ) : (
              <EmptyState title="No subscription data" compact />
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}

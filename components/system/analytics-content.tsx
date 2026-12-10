'use client';

import { useState } from 'react';
import Link from 'next/link';
import { cn } from '@/lib/utils';
import { SmartTable, type SmartRow } from '@/components/shared/smart-table';
import { LoadError } from '@/components/shared/load-error';
import { UnavailableNotice } from '@/components/shared/unavailable-notice';
import { GivingTrendChart } from '@/components/system/giving-trend-chart';
import { getSystemTenants, getSystemUsers, getSystemSubscriptions, statusLabel } from '@/lib/api/system';
import { getUnifiedDashboard, givingTrend } from '@/lib/api/dashboard';
import { useLoad, type Load } from '@/lib/api/use-load';

/**
 * System → Analytics (778:38441). Distinct from the Ministry AnalyticsContent
 * the page used to (wrongly) reuse: the System design's tabs are
 * Finances / Tenants / Users / Subscription (Ministry's are Finance / Groups /
 * Events / Media / Members) and the subtitle is "Monitor your multi-tenant church
 * platform". Only Finances has a series to chart.
 */

const TABS = ['Finances', 'Tenants', 'Users', 'Subscription'] as const;
type Tab = (typeof TABS)[number];

const STATUS: Record<string, string> = {
  Active: 'text-[#22a45d]',
  Pending: 'text-[#ff8d28]',
  Inactive: 'text-[#eb0000]',
  Suspended: 'text-[#ff8d28]',
};

function Badge({ value }: { value: string }) {
  return <span className={cn('font-medium', STATUS[value])}>{value}</span>;
}

function ViewLink({ href }: { href: string }) {
  return <Link href={href} className="font-medium text-brand-blue no-underline">View</Link>;
}

const loadDashboard = () => getUnifiedDashboard('LAST_30_DAYS', 'USD', undefined, 'system');
const loadTenants = () => getSystemTenants();
const loadSubscriptions = () => getSystemSubscriptions(0, 20);

function LoadedTable({
  load,
  title,
  headers,
  rows,
  failure,
}: {
  load: Load<unknown>;
  title: string;
  headers: string[];
  rows: SmartRow[];
  failure: string;
}) {
  if (load.loading) return <p className="py-10 text-center text-[14px] text-brand-gray-500">Loading…</p>;
  if (load.failed) return <LoadError message={failure} onRetry={load.reload} />;
  return (
    <SmartTable
      key={title}
      title={title}
      headers={headers}
      rows={rows}
      filterOptions={[...new Set(rows.map((r) => r.group).filter(Boolean) as string[])]}
      filterAll="All"
    />
  );
}

export function SystemAnalyticsContent() {
  const [tab, setTab] = useState<Tab>('Finances');
  const dashboard = useLoad(loadDashboard);
  const tenants = useLoad(loadTenants);
  const users = useLoad(getSystemUsers);
  const subscriptions = useLoad(loadSubscriptions);

  const tenantNames = new Map(tenants.data?.map((t) => [t.id, t.name]));

  const tenantRows: SmartRow[] = (tenants.data ?? []).map((t) => ({
    group: t.status,
    text: [t.name, t.status, t.createdAt],
    cells: [
      <span key="t" className="font-medium">{t.name}</span>,
      <Badge key="s" value={t.status} />,
      t.createdAt || '—',
      <ViewLink key="a" href={`/system/tenants/${t.id}`} />,
    ],
  }));

  const userRows: SmartRow[] = (users.data ?? []).map((u) => ({
    group: u.status,
    text: [u.name, u.email, u.role, u.status, u.createdAt],
    cells: [
      <span key="n" className="font-medium">{u.name || u.email}</span>,
      u.email || '—',
      u.role || '—',
      <Badge key="s" value={u.status} />,
      u.createdAt || '—',
      <ViewLink key="a" href={`/system/platform-users/${u.id}`} />,
    ],
  }));

  const subscriptionRows: SmartRow[] = (subscriptions.data?.content ?? []).map((s) => {
    const tenant = tenantNames.get(s.tenantId ?? '') ?? s.tenantId ?? '—';
    const plan = s.planName ?? s.planCode ?? '—';
    const status = statusLabel(s.status ?? '');
    const renews = s.currentPeriodEnd ?? s.nextBillingAt;
    const renewal = renews ? new Date(renews).toLocaleDateString() : '—';
    return {
      group: status,
      text: [tenant, plan, status, renewal],
      cells: [
        <span key="t" className="font-medium">{tenant}</span>,
        plan,
        <Badge key="s" value={status} />,
        renewal,
      ],
    };
  });

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-[26px] font-bold lg:text-[32px]">Analytics</h1>
        <p className="mt-1 text-[14px] text-brand-gray-500">
          Monitor your multi-tenant church platform
        </p>
      </div>

      <div className="flex flex-wrap gap-1 rounded-full bg-[#f6f8fb] p-1 text-[13px] w-fit">
        {TABS.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={cn(
              'rounded-full px-5 py-2 transition-colors',
              tab === t
                ? 'bg-white font-medium text-brand-blue shadow-sm'
                : 'text-brand-gray-500'
            )}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === 'Finances' && (
        <>
          <div className="rounded-[14px] bg-white p-6">
            <h2 className="text-[18px] font-bold">Financial Overview</h2>
            {dashboard.failed ? (
              <LoadError className="mt-4" message="The financial overview could not be loaded." onRetry={dashboard.reload} />
            ) : dashboard.loading ? (
              <p className="py-10 text-center text-[14px] text-brand-gray-500">Loading…</p>
            ) : (
              <GivingTrendChart data={givingTrend(dashboard.data?.rawSections ?? [])} />
            )}
          </div>
          <UnavailableNotice title="Recent transactions are not available">
            The platform does not provide a list of transactions across churches.
          </UnavailableNotice>
        </>
      )}

      {tab === 'Tenants' && (
        <LoadedTable
          load={tenants}
          title="Recent Tenants"
          headers={['Tenant', 'Status', 'Created', 'Action']}
          rows={tenantRows}
          failure="Tenants could not be loaded."
        />
      )}

      {tab === 'Users' && (
        <LoadedTable
          load={users}
          title="Recent Users"
          headers={['Name', 'Email', 'Role', 'Status', 'Joined', 'Action']}
          rows={userRows}
          failure="Users could not be loaded."
        />
      )}

      {tab === 'Subscription' && (
        <LoadedTable
          load={subscriptions}
          title="Recent Subscriptions"
          headers={['Tenant', 'Plan', 'Status', 'Renewal']}
          rows={subscriptionRows}
          failure="Subscriptions could not be loaded."
        />
      )}
    </div>
  );
}

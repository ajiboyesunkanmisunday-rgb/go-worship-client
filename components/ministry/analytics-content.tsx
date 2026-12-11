'use client';

import { cn } from '@/lib/utils';
import { ChartContainer, type ChartConfig } from '@/components/ui/chart';
import { useState } from 'react';
import { Area, AreaChart, XAxis, YAxis } from 'recharts';
import { TransactionsTable, toTransaction } from './shared';
import { LoadError } from '@/components/shared/load-error';
import { getUnifiedDashboard } from '@/lib/api/dashboard';
import { useLoad } from '@/lib/api/use-load';
import { getTenantOrganizationAnalytics, getTenantBillingPayments } from '@/lib/api/tenant';

/**
 * Tabs per the Church Admin "Analytics Dashboard" frame (494:22178). The frame's
 * tab bar has five labels — Finance (530:28840), Groups (530:28841),
 * Events (530:28842), Media (530:28843), Members (530:35544) — each rendering the
 * same "<Tab> overview" chart + Transactions table pattern.
 */
const TABS = ['Finance', 'Groups', 'Events', 'Media', 'Members'] as const;

const chartConfig = {
  value: { label: 'Overview', color: '#5a4fe0' },
} satisfies ChartConfig;

async function loadFinanceSeries() {
  const stats = await getUnifiedDashboard('LAST_30_DAYS', 'USD', 'FINANCE');
  if (!stats) throw new Error('Dashboard unavailable');
  const series = stats.rawSections
    .flatMap((section) => section.series)
    .find((s) => s.points.length > 0);
  return {
    label: series?.label ?? '',
    points: (series?.points ?? []).map((point) => {
      const at = new Date(point.timestamp ?? '');
      return {
        date: Number.isNaN(at.getTime())
          ? (point.label ?? '')
          : at.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        value: point.value,
      };
    }),
  };
}

async function loadTransactions() {
  const page = await getTenantBillingPayments(0, 50);
  return (page?.content ?? []).map(toTransaction);
}

export function AnalyticsContent() {
  const [tab, setTab] = useState<(typeof TABS)[number]>('Finance');
  const finance = useLoad(loadFinanceSeries);
  const transactions = useLoad(loadTransactions);
  const organization = useLoad(getTenantOrganizationAnalytics);

  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-[26px] font-bold lg:text-[32px]">
        Analytics Dashboard
      </h1>

      <div className="flex flex-wrap gap-6 border-b border-[#ededed]">
        {TABS.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={cn(
              'pb-3 text-[14px] transition-colors',
              tab === t
                ? '-mb-px border-b-2 border-brand-blue font-medium text-brand-blue'
                : 'text-brand-gray-500 hover:text-black'
            )}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="rounded-[14px] bg-white p-6">
        <h2 className="text-[18px] font-bold">{tab} overview</h2>
        {tab !== 'Finance' ? (
          <p className="py-10 text-center text-[13px] text-brand-gray-500">
            A trend chart for {tab.toLowerCase()} is not available yet.
          </p>
        ) : finance.failed ? (
          <LoadError message="The finance trend could not be loaded." onRetry={finance.reload} className="mt-4" />
        ) : !finance.data ? (
          <p role="status" className="py-10 text-center text-[13px] text-brand-gray-500">Loading…</p>
        ) : finance.data.points.length === 0 ? (
          <p className="py-10 text-center text-[13px] text-brand-gray-500">
            There is no finance activity to chart for the last 30 days.
          </p>
        ) : (
          <>
            <p className="mt-0.5 text-[13px] text-brand-gray-500">{finance.data.label}</p>
            <ChartContainer config={chartConfig} className="mt-4 h-[280px] w-full">
              <AreaChart
                data={finance.data.points}
                margin={{ top: 10, right: 8, bottom: 4, left: 4 }}
              >
                <defs>
                  <linearGradient id="analyticsFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#5a4fe0" stopOpacity={0.5} />
                    <stop offset="100%" stopColor="#5a4fe0" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <XAxis
                  dataKey="date"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                  tick={{ fontSize: 11 }}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 11 }}
                  width={56}
                  tickFormatter={(v) => Number(v).toLocaleString()}
                />
                <Area
                  type="monotone"
                  dataKey="value"
                  stroke="#5a4fe0"
                  strokeWidth={2}
                  fill="url(#analyticsFill)"
                />
              </AreaChart>
            </ChartContainer>
          </>
        )}
      </div>

      {transactions.failed ? (
        <LoadError message="Transactions could not be loaded." onRetry={transactions.reload} />
      ) : !transactions.data ? (
        <p role="status" className="text-[13px] text-brand-gray-500">Loading transactions…</p>
      ) : (
        <TransactionsTable rows={transactions.data} />
      )}

      {organization.failed ? (
        <LoadError message="The organisation overview could not be loaded." onRetry={organization.reload} />
      ) : organization.data && Object.keys(organization.data).length > 0 && (
        <div className="rounded-[14px] bg-white p-6">
          <p className="text-[16px] font-bold mb-4">Organisation Overview</p>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {Object.entries(organization.data).map(([key, val]) => {
              if (val === null || val === undefined || typeof val === 'object') return null;
              const label = key.replace(/([A-Z])/g, ' $1').replace(/^./, (s) => s.toUpperCase());
              return (
                <div key={key} className="rounded-[10px] border border-[#f0f0f0] p-4">
                  <p className="text-[11px] text-brand-gray-500 uppercase tracking-wide">{label}</p>
                  <p className="mt-1 break-all text-[22px] font-bold text-[#333]">{String(val)}</p>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

'use client';

import Link from 'next/link';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { Cell, Pie, PieChart, ResponsiveContainer } from 'recharts';
import { DashboardAlerts } from '@/components/shared/dashboard-extras';
import {
  ActivityPanel,
  CardSkeletons,
  DashboardHeader,
  HeadlineCard,
  MoreFigures,
  TrendPanel,
  ViewSelect,
  formatCount,
  metricValue,
  useDashboardView,
  type ActivityItem,
  type Tone,
} from '@/components/shared/dashboard-layout';
import { LoadError } from '@/components/shared/load-error';
import { StackTabs } from '@/components/shared/stack-tabs';
import { RefreshButton } from '@/components/shared/refresh-button';
import { givingSeries, givingTrend } from '@/lib/api/dashboard';
import { headlineMetrics, metricCaption } from '@/lib/api/dashboard-display';
import { getSystemAuditSensitiveActions, getSystemSubscriptions, getSystemTenantCount } from '@/lib/api/system';
import { useLoad } from '@/lib/api/use-load';
import { SECTION_SUBTITLES } from '@/lib/dashboard-text';
import { EmptyState } from '@/components/shared/empty-state';

const HEADLINE = [
  'TOTAL_TENANTS',
  'ACTIVE_TENANTS',
  'TOTAL_USERS',
  'ACTIVE_USERS',
  'TOTAL_GIVING',
  'DONATION_TOTAL',
  'RECEIVED_DONATIONS',
  'TOTAL_CAMPUSES',
];
const TONES: Tone[] = ['grey', 'mint', 'teal', 'ice'];

const AREAS = ['Tenants', 'Subscriptions', 'Security'] as const;
type Area = (typeof AREAS)[number];

const SECTION_AREA: Record<string, Area> = {
  SUBSCRIPTIONS: 'Subscriptions',
  SECURITY: 'Security',
  COMPLIANCE: 'Security',
  AUDIT: 'Security',
};

const PIE_COLORS = ['var(--brand-blue)', '#f59e0b', '#e5e9f5'];

function TenantStatusPie({ active, trial, total }: { active: number; trial: number; total: number }) {
  const other = Math.max(0, total - active - trial);
  const slices = [
    { name: 'Active', value: active, color: PIE_COLORS[0] },
    { name: 'Trial',  value: trial,  color: PIE_COLORS[1] },
    { name: 'Other',  value: other,  color: PIE_COLORS[2] },
  ].filter((s) => s.value > 0);
  const displaySlices = slices.length > 0 ? slices : [{ name: 'None', value: 1, color: '#e5e9f5' }];

  return (
    <div className="relative flex min-h-[148px] flex-col justify-between rounded-[15px] border border-[#dfdfdf] bg-white p-5">
      <span className="text-card-title">Tenant status</span>
      <div className="flex items-center gap-3">
        <div className="h-[70px] w-[70px] shrink-0">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={displaySlices}
                cx="50%" cy="50%"
                innerRadius={20} outerRadius={33}
                paddingAngle={displaySlices.length > 1 ? 3 : 0}
                dataKey="value"
                isAnimationActive={false}
              >
                {displaySlices.map((s) => <Cell key={s.name} fill={s.color} />)}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
        </div>
        <div className="flex flex-col gap-1 text-[11px]">
          {slices.length > 0 ? slices.map((s) => (
            <div key={s.name} className="flex items-center gap-1.5">
              <span className="size-2 shrink-0 rounded-full" style={{ background: s.color }} />
              <span className="text-brand-gray-500">{s.name} <strong>{s.value}</strong></span>
            </div>
          )) : (
            <span className="text-brand-gray-500 text-[11px]">No tenants yet</span>
          )}
        </div>
      </div>
    </div>
  );
}

const loadTenantCounts = () =>
  Promise.all([getSystemTenantCount(), getSystemTenantCount('ACTIVE'), getSystemTenantCount('TRIAL')]).then(
    ([total, active, trial]) => ({ total, active, trial })
  );

const loadSubscriptionCounts = () =>
  Promise.all([getSystemSubscriptions(0, 1), getSystemSubscriptions(0, 1, 'PAST_DUE')]).then(([all, pastDue]) => ({
    total: all.totalElements,
    pastDue: pastDue.totalElements,
  }));

const timeAgo = (at: number) => {
  if (!at) return '';
  const hours = Math.floor((Date.now() - at) / 3600000);
  return hours < 24 ? `${hours}h ago` : `${Math.floor(hours / 24)}d ago`;
};

const loadActivity = () =>
  getSystemAuditSensitiveActions().then((events) =>
    events.map((e, i): ActivityItem => {
      const action = e.action ?? 'Event';
      const resource = e.resourceType ?? e.resourceId;
      const at = Date.parse(e.createdAt ?? '') || 0;
      return {
        key: String(i),
        title: resource ? `${action}: ${resource}` : action,
        detail: e.username ?? e.userId,
        at,
        when: timeAgo(at),
      };
    })
  );

export function SystemDashboard() {
  const view = useDashboardView('PLATFORM', 'system');
  const activity = useLoad(loadActivity);
  const tenantCounts = useLoad(loadTenantCounts);
  const subscriptions = useLoad(loadSubscriptionCounts);
  const { pastDue, total: totalSubscriptions } = subscriptions.data ?? {};
  const [area, setArea] = useState<Area>('Tenants');

  const refresh = () => {
    view.reload();
    tenantCounts.reload();
    subscriptions.reload();
    activity.reload();
  };

  const series = givingSeries(view.sections);
  const headline = headlineMetrics(view.sections, HEADLINE);

  const dateRangeLabel = (() => {
    const end = new Date();
    const start = new Date(end);
    start.setDate(end.getDate() - 30);
    const short = (d: Date) => d.toLocaleDateString('en-US', { month: 'short', day: '2-digit' });
    return `${short(start)} – ${short(end)}`;
  })();

  return (
    <div className="flex flex-col gap-5">
      <DashboardHeader
        title="Platform overview"
        subtitle={`Monitor your multi-tenant church platform${view.access ? ` · ${view.access}` : ''}`}
      >
        <ViewSelect families={view.families} value={view.family} onChange={view.choose} />
        <span className="hidden text-[13px] text-brand-gray-500 sm:inline">{dateRangeLabel}</span>
        <RefreshButton
          onClick={refresh}
          busy={view.loading || tenantCounts.loading || subscriptions.loading || activity.loading}
        />
        <Link
          href="/system/tenants/create"
          className="flex h-10 items-center gap-2 rounded-[8px] bg-[#22a45d] px-4 text-[14px] font-medium text-white no-underline transition-colors hover:bg-[#1c8c4f]"
        >
          <Plus aria-hidden="true" className="size-4" />
          Add Tenant
        </Link>
      </DashboardHeader>

      <DashboardAlerts alerts={view.alerts} portal="system" />

      {view.loading ? (
        <CardSkeletons className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4" />
      ) : view.failed ? (
        <LoadError message="Dashboard data could not be loaded." onRetry={view.reload} />
      ) : headline.length > 0 ? (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
          {headline.map(({ metric, section }, i) => {
            const { value, unavailable } = metricValue(metric);
            return (
              <HeadlineCard
                key={metric.code}
                label={metric.label}
                value={value}
                caption={unavailable ? undefined : metricCaption(metric, section.metrics)}
                tone={TONES[i]}
              />
            );
          })}
        </div>
      ) : (
        <div className="surface"><EmptyState title="No data for this category yet" /></div>
      )}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <TrendPanel
          chart={{
            id: 'giving-trend',
            title: 'Giving volume trend',
            unit: series?.unit,
            currency: series?.currency,
            source: 'time',
            preferred: 'area',
            points: givingTrend(view.sections).map((point) => ({ label: point.month, value: point.value })),
          }}
          loading={view.loading}
          failed={view.failed}
          onRetry={view.reload}
          empty="No giving trend is available for this view."
        />
        <ActivityPanel
          items={activity.data ?? []}
          loading={activity.loading}
          failed={activity.failed}
          onRetry={activity.reload}
          href="/system/audit-logs"
        />
      </div>

      <StackTabs tabs={AREAS} value={area} onChange={setArea} label="Platform areas">
        <div className="flex flex-col gap-5">
          {area === 'Tenants' && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <HeadlineCard
                label="Trial tenants"
                value={tenantCounts.data ? formatCount(tenantCounts.data.trial) : '—'}
                caption={tenantCounts.data && `of ${formatCount(tenantCounts.data.total)} tenants`}
                tone="rose"
              />
              {tenantCounts.data && <TenantStatusPie {...tenantCounts.data} />}
            </div>
          )}
          {area === 'Subscriptions' && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <HeadlineCard
                label="Past-due subscriptions"
                value={pastDue === undefined ? '—' : formatCount(pastDue)}
                caption={totalSubscriptions === undefined ? undefined : `of ${formatCount(totalSubscriptions)} subscriptions`}
                tone="peach"
              />
            </div>
          )}
          {(tenantCounts.failed || subscriptions.failed) && (
            <LoadError
              message="Tenant and subscription counts could not be loaded."
              onRetry={() => {
                tenantCounts.reload();
                subscriptions.reload();
              }}
            />
          )}
          {!view.loading && !view.failed && (
            <MoreFigures
              sections={view.sections.filter((section) => (SECTION_AREA[section.type] ?? 'Tenants') === area)}
              headline={headline.map(({ metric }) => metric.code)}
              subtitles={SECTION_SUBTITLES}
              portal="system"
              omitSeries={series?.code}
            />
          )}
        </div>
      </StackTabs>
    </div>
  );
}

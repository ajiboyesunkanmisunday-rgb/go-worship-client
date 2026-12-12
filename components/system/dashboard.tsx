'use client';

import { StatCard } from '@/components/ministry/shared';
import { cn } from '@/lib/utils';
import { ArrowUpRight } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Cell, Pie, PieChart, ResponsiveContainer } from 'recharts';
import { getSystemAuditSensitiveActions, getSystemSubscriptions, getSystemTenantCount } from '@/lib/api/system';
import { metricChart } from '@/lib/api/metric-chart';
import { getUnifiedDashboard, givingTrend, type DashboardAlert, type DashboardSection } from '@/lib/api/dashboard';
import { useLoad } from '@/lib/api/use-load';
import { DashboardAlerts, SectionExtras } from '@/components/shared/dashboard-extras';
import { getProfile } from '@/lib/api/auth';
import { LoadError } from '@/components/shared/load-error';
import { ChartCard, SectionCharts } from '@/components/shared/dashboard-charts';
import { RefreshButton } from '@/components/shared/refresh-button';
import { metricNotes, type ChartData } from '@/lib/api/dashboard-display';

/* Family codes from the API map to human-readable tab labels. */
const FAMILY_LABELS: Record<string, string> = {
  ENGAGEMENT:           'Engagement',
  FINANCE:              'Finance',
  COMMUNICATIONS:       'Communications',
  PLATFORM:             'Platform',
  TENANT_OPERATIONS:    'Tenant Operations',
  CONTENT:              'Content',
  SECURITY:             'Security',
  GUEST_SELF_SERVICE:   'Guest Self Service',
  CUSTOMER_SELF_SERVICE:'Customer Self Service',
  CAMPUS_OPERATIONS:    'Campus Operations',
};

const DEFAULT_FAMILIES = Object.keys(FAMILY_LABELS);

/* Section subtitles (not in API response, matched to DO). */
const SECTION_SUBTITLES: Record<string, string> = {
  PLATFORM_OVERVIEW:   'Current platform tenant, user, campus and session health.',
  SECURITY:            'Authentication, session, MFA and audit health.',
  TENANT_GROWTH:       'Tenants created during the selected period.',
  COMPLIANCE:          'Authentication, session, MFA and audit health.',
  AUDIT:               'Authentication, session, MFA and audit health.',
  SUBSCRIPTIONS:       'Platform subscription and invoice health.',
  TENANTS:             'Authorized tenant and campus operational summary.',
  OVERVIEW:            'Tenant operational overview.',
  MEMBERS:             'Member and user summary.',
  CAMPUSES:            'Campus operations summary.',
  USERS:               'User account summary.',
  SUBSCRIPTION:        'Subscription and billing details.',
  EVENTS:              'Events and attendance summary.',
  CONTENT:             'Published content summary.',
  GIVING:              'Giving and donation summary.',
  ENGAGEMENT_OVERVIEW: 'Member engagement summary.',
};

function fmt(n: number | string): string {
  if (typeof n === 'string' && n) return n;
  if (!n) return '0';
  return Number(n).toLocaleString();
}

/** Render a single API section block */
function SectionBlock({ section }: { section: DashboardSection }) {
  const subtitle = SECTION_SUBTITLES[section.type] ?? '';
  const hasMetrics = section.metrics.length > 0;
  const history = section.series.flatMap((s) => s.points.map((pt) => pt.value));
  const hasChart = history.length > 0;

  const hasExtras = section.breakdowns.length > 0 || section.tables.length > 0 || section.actions.length > 0;

  if (!hasMetrics && !hasChart && !hasExtras) return null;

  return (
    <div className="flex flex-col gap-4">
      <div>
        <p className="text-[16px] font-bold">{section.title}</p>
        {subtitle && <p className="mt-0.5 text-[13px] text-brand-gray-500">{subtitle}</p>}
      </div>
      {hasMetrics && (
        <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
          {section.metrics.map((m, i) => {
            const isUnavailable = m.status === 'NOT_AVAILABLE' || m.status === 'UNAVAILABLE';
            return (
              <StatCard
                key={m.code}
                title={m.label}
                value={isUnavailable ? 'NOT AVAILABLE' : (m.formattedValue || fmt(m.value))}
                variant={i === 0 ? 'blue' : 'white'}
                trend={m.trend}
                subtitle={isUnavailable ? undefined : metricNotes(m)}
                chart={isUnavailable ? null : metricChart(m, section.metrics, history)}
              />
            );
          })}
        </div>
      )}
      <SectionCharts section={section} />
      <SectionExtras section={{ ...section, breakdowns: [] }} portal="system" />
    </div>
  );
}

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
    <div className="relative flex min-h-[135px] flex-col justify-between rounded-[14px] bg-white p-5">
      <div className="flex items-start justify-between">
        <span className="text-[15px] text-[#333]">Tenant Status</span>
        <span className="flex size-8 items-center justify-center rounded-full bg-brand-blue/10">
          <ArrowUpRight className="size-4 text-brand-blue" />
        </span>
      </div>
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

const loadActivity = () =>
  getSystemAuditSensitiveActions().then((events) =>
    events.slice(0, 5).map((e) => {
      const action = e.action ?? 'Event';
      const resource = e.resourceType ?? e.resourceId;
      let meta = e.username ?? e.userId ?? '';
      const at = e.createdAt ? new Date(e.createdAt).getTime() : NaN;
      if (!isNaN(at)) {
        const hours = Math.floor((Date.now() - at) / 3600000);
        meta += `${meta ? ' · ' : ''}${hours < 24 ? `${hours}h ago` : `${Math.floor(hours / 24)}d ago`}`;
      }
      return { title: resource ? `${action}: ${resource}` : action, meta };
    })
  );

export function SystemDashboard() {
  const [rawSections, setRawSections] = useState<DashboardSection[]>([]);
  const [alerts, setAlerts] = useState<DashboardAlert[]>([]);
  const [adminName, setAdminName] = useState('');
  const profile = useLoad(getProfile);
  const [dashFamily, setDashFamily] = useState('PLATFORM');
  const [families, setFamilies] = useState<string[]>(DEFAULT_FAMILIES);
  const [access, setAccess] = useState<string>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const activity = useLoad(loadActivity);
  // The dashboard figures are refused to some roles; the greeting should not depend on them.
  const greetingName = adminName || profile.data?.fullName;
  const tenantCounts = useLoad(loadTenantCounts);
  const subscriptions = useLoad(loadSubscriptionCounts);
  const { pastDue, total: totalSubscriptions } = subscriptions.data ?? {};

  const loadFamily = useCallback(async (family: string) => {
    setLoading(true);
    setError(null);
    try {
      const u = await getUnifiedDashboard('LAST_30_DAYS', 'USD', family.toUpperCase().replace(/ /g, '_'), 'system');

      if (u.adminDisplayName) setAdminName(u.adminDisplayName);
      if (u.availableFamilies.length > 0) setFamilies(u.availableFamilies);

      setRawSections(u.rawSections);
      setAlerts(u.alerts);
      setAccess(u.access);
    } catch {
      setError('Dashboard data could not be loaded.');
      setRawSections([]);
      setAccess(undefined);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFamily('PLATFORM');
  }, [loadFamily]);

  const handleTabChange = (familyCode: string) => {
    setDashFamily(familyCode);
    loadFamily(familyCode);
  };

  const refresh = () => {
    void loadFamily(dashFamily);
    tenantCounts.reload();
    subscriptions.reload();
    activity.reload();
  };

  const giving: ChartData = {
    id: 'giving-trend',
    title: 'Giving Volume Trend',
    source: 'time',
    preferred: 'area',
    points: givingTrend(rawSections).map((point) => ({ label: point.month, value: point.value })),
  };

  const dateRangeLabel = (() => {
    const end = new Date();
    const start = new Date(end);
    start.setDate(end.getDate() - 30);
    const fmt2 = (d: Date) =>
      d.toLocaleDateString('en-US', { month: 'short', day: '2-digit' });
    return `${fmt2(start)} – ${fmt2(end)}`;
  })();

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-[26px] font-bold lg:text-[32px]">
            Hello{greetingName ? `, ${greetingName}` : ''} 👋
          </h1>
          <p className="mt-1 text-[14px] text-brand-gray-500">
            Go Worship{access ? ` · ${access}` : ''}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-[13px] text-brand-gray-500">{dateRangeLabel}</span>
          <RefreshButton
            onClick={refresh}
            busy={loading || tenantCounts.loading || subscriptions.loading || activity.loading}
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-2 text-[13px]">
        {families.map((f) => {
          const label = FAMILY_LABELS[f] ?? f;
          return (
            <button
              key={f}
              type="button"
              onClick={() => handleTabChange(f)}
              className={cn(
                'rounded-full border px-4 py-1.5 transition-colors',
                f === dashFamily
                  ? 'border-brand-blue bg-brand-blue text-white'
                  : 'border-[#e5e5e5] text-brand-gray-500 hover:border-brand-blue/40'
              )}
            >
              {label}
            </button>
          );
        })}
      </div>

      {/* Dynamic sections from API */}
      <DashboardAlerts alerts={alerts} portal="system" />

      {loading ? (
        <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-[90px] animate-pulse rounded-[14px] bg-white" />
          ))}
        </div>
      ) : error ? (
        <LoadError message={error} onRetry={() => void loadFamily(dashFamily)} />
      ) : rawSections.length > 0 ? (
        <div className="flex flex-col gap-6">
          {rawSections.map((section) => (
            <SectionBlock key={section.type} section={section} />
          ))}
        </div>
      ) : (
        <div className="rounded-[14px] bg-white px-5 py-8 text-center text-[13px] text-brand-gray-500">
          No data available for this category.
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.7fr_1fr]">
        {!loading && !error && giving.points.length > 0 ? (
          <ChartCard chart={giving} color="#5a4fe0" headingClassName="text-[18px] font-bold" heightClassName="h-[260px]" />
        ) : (
          <div className="rounded-[14px] bg-white p-6">
            <h2 className="text-[18px] font-bold">Giving Volume Trend</h2>
            <p className="flex h-[260px] items-center justify-center text-[13px] text-brand-gray-500">
              {loading
                ? 'Loading…'
                : error
                  ? 'The giving trend could not be loaded.'
                  : 'No giving trend is available for this view.'}
            </p>
          </div>
        )}

        <div className="rounded-[14px] bg-white p-6">
          <h2 className="text-[18px] font-bold">Recent Activity</h2>
          {activity.failed ? (
            <LoadError className="mt-4" message="Recent activity could not be loaded." onRetry={activity.reload} />
          ) : activity.loading ? (
            <p className="mt-4 text-[13px] text-brand-gray-500">Loading…</p>
          ) : !activity.data?.length ? (
            <p className="mt-4 text-[13px] text-brand-gray-500">No recent activity.</p>
          ) : (
            <ul className="mt-4 flex flex-col gap-4">
              {activity.data.map((a, i) => (
                <li key={i} className="flex gap-3">
                  <span className="mt-1 size-2 shrink-0 rounded-full bg-brand-blue" />
                  <div>
                    <p className="text-[13px] font-medium">{a.title}</p>
                    <p className="text-[12px] text-brand-gray-500">{a.meta}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          title="Trial Tenants"
          value={tenantCounts.data ? fmt(tenantCounts.data.trial) : '—'}
          variant="white"
          chart={
            tenantCounts.data && {
              kind: 'share',
              part: tenantCounts.data.trial,
              whole: tenantCounts.data.total,
              caption: `of ${fmt(tenantCounts.data.total)} tenants`,
            }
          }
        />
        <StatCard
          title="Past-due Subscriptions"
          value={pastDue === undefined ? '—' : fmt(pastDue)}
          variant="white"
          chart={
            pastDue === undefined || totalSubscriptions === undefined
              ? null
              : { kind: 'share', part: pastDue, whole: totalSubscriptions, caption: `of ${fmt(totalSubscriptions)} subscriptions` }
          }
        />
        {tenantCounts.data && <TenantStatusPie {...tenantCounts.data} />}
      </div>
      {(tenantCounts.failed || subscriptions.failed) && (
        <LoadError
          message="Tenant and subscription counts could not be loaded."
          onRetry={() => {
            tenantCounts.reload();
            subscriptions.reload();
          }}
        />
      )}
    </div>
  );
}

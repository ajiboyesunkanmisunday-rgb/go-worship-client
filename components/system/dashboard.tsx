'use client';

import { StatCard } from '@/components/ministry/shared';
import { ChartContainer, type ChartConfig } from '@/components/ui/chart';
import { cn } from '@/lib/utils';
import { ArrowUpRight } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Area, AreaChart, Bar, BarChart, Cell, Pie, PieChart, XAxis, YAxis } from 'recharts';
import { ResponsiveContainer } from 'recharts';
import { type SystemStats, getSystemStats, getSystemAuditEventsRecent } from '@/lib/api/system';
import { getUnifiedDashboard, type DashboardSection } from '@/lib/api/dashboard';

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

const areaConfig = {
  value: { label: 'Trend', color: '#5a4fe0' },
} satisfies ChartConfig;

const barConfig = {
  value: { label: 'Count', color: '#243f84' },
} satisfies ChartConfig;


function fmt(n: number | string): string {
  if (typeof n === 'string' && n) return n;
  if (!n) return '0';
  return Number(n).toLocaleString();
}

/** Render a single API section block */
function SectionBlock({ section }: { section: DashboardSection }) {
  const subtitle = SECTION_SUBTITLES[section.type] ?? '';
  const hasMetrics = section.metrics.length > 0;
  const hasActions = (section.actions?.length ?? 0) > 0;
  const chartPoints = section.series.flatMap((s) =>
    s.points.map((pt) => {
      const label = pt.timestamp
        ? new Date(pt.timestamp).toLocaleDateString('en-US', { month: 'short' })
        : (pt.label ?? '');
      return { month: label, value: pt.value };
    })
  );
  const hasChart = chartPoints.length > 0;

  if (!hasMetrics && !hasChart) return null;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[16px] font-bold">{section.title}</p>
          {subtitle && <p className="mt-0.5 text-[13px] text-brand-gray-500">{subtitle}</p>}
        </div>
        {hasActions && (
          <div className="flex shrink-0 flex-wrap gap-2">
            {section.actions!.map((action) => (
              <button
                key={action.code}
                type="button"
                className="rounded-full border border-brand-blue/30 px-3 py-1 text-[12px] text-brand-blue transition-colors hover:bg-brand-blue/5"
              >
                {action.label}{action.requiresMfa ? ' – MFA' : ''}
              </button>
            ))}
          </div>
        )}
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
              />
            );
          })}
        </div>
      )}
      {hasChart && (
        <div className="rounded-[14px] bg-white p-6">
          <ChartContainer config={barConfig} className="h-[200px] w-full">
            <BarChart data={chartPoints} margin={{ top: 8, right: 8, bottom: 4, left: 4 }}>
              <XAxis dataKey="month" tickLine={false} axisLine={false} tickMargin={8} tick={{ fontSize: 11 }} interval={0} />
              <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 11 }} width={40} />
              <Bar dataKey="value" fill="#243f84" radius={[4, 4, 0, 0]} barSize={20} isAnimationActive={false} />
            </BarChart>
          </ChartContainer>
        </div>
      )}
    </div>
  );
}

const PIE_COLORS = ['#243f84', '#f59e0b', '#e5e9f5'];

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

export function SystemDashboard() {
  const [rawSections, setRawSections] = useState<DashboardSection[]>([]);
  const [trendData, setTrendData] = useState<{ month: string; value: number }[]>([]);
  const [activity, setActivity] = useState<{ title: string; meta: string }[]>([]);
  const [adminName, setAdminName] = useState('Admin');
  const [dashFamily, setDashFamily] = useState('PLATFORM');
  const [families, setFamilies] = useState<string[]>(DEFAULT_FAMILIES);
  const [stats, setStats] = useState<SystemStats>({ totalTenants: 0, activeTenants: 0, totalUsers: 0, givingVolume: '', trialTenants: 0, overduePayments: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadFamily = useCallback(async (family: string) => {
    setLoading(true);
    setError(null);
    try {
      const u = await getUnifiedDashboard('LAST_30_DAYS', 'USD', family.toUpperCase().replace(/ /g, '_'), 'system');
      if (!u) {
        setRawSections([]);
        return;
      }

      if (u.adminDisplayName) setAdminName(u.adminDisplayName);
      if (u.availableFamilies.length > 0) setFamilies(u.availableFamilies);

      setRawSections(u.rawSections);

      // Keep stats for bottom panels
      setStats((prev) => ({
        ...prev,
        totalTenants:    u.totalTenants,
        activeTenants:   u.activeTenants,
        trialTenants:    u.newTenants ?? prev.trialTenants,
        totalUsers:      u.totalUsers,
        givingVolume:    u.totalGiving,
      }));

      if (u.trend.length > 0) {
        setTrendData(u.trend.map((p) => ({ month: p.label, value: p.value })));
      }
    } catch {
      setError('Dashboard data could not be loaded. Please try again.');
      setRawSections([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {

    loadFamily('PLATFORM');

    getSystemStats()
      .then((s) => {
        if (!s) return;
        setStats((prev) => ({
          ...prev,
          totalTenants: s.totalTenants ?? prev.totalTenants,
          activeTenants: s.activeTenants ?? prev.activeTenants,
          totalUsers: s.totalUsers ?? prev.totalUsers,
          givingVolume: s.givingVolume ?? prev.givingVolume,
          trialTenants: s.trialTenants ?? prev.trialTenants,
          overduePayments: s.overduePayments ?? prev.overduePayments,
        }));
      })
      .catch(() => {});

    getSystemAuditEventsRecent()
      .then((arr) => {
        const mapped = arr.slice(0, 5).map((e) => {
          const action = String(e.action ?? e.eventType ?? 'Event');
          const resource = String(e.targetType ?? e.targetId ?? '');
          const actor = String(e.actorEmail ?? e.actorId ?? '');
          const at = e.createdAt;
          let meta = actor;
          if (at) {
            const dt = new Date(at);
            if (!isNaN(dt.getTime())) {
              const diffH = Math.floor((Date.now() - dt.getTime()) / 3600000);
              meta += diffH < 24 ? ` · ${diffH}h ago` : ` · ${Math.floor(diffH / 24)}d ago`;
            }
          }
          const title = resource ? `${action}: ${resource}` : action;
          return { title, meta };
        });
        setActivity(mapped);
      })
      .catch(() => {});

  }, [loadFamily]);

  const handleTabChange = (familyCode: string) => {
    setDashFamily(familyCode);
    loadFamily(familyCode);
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
            Hello, {adminName} 👋
          </h1>
          <p className="mt-1 text-[14px] text-brand-gray-500">
            Go Worship
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-[13px] text-brand-gray-500">{dateRangeLabel}</span>
          <button
            type="button"
            className="rounded-full border border-[#e5e5e5] px-4 py-1.5 text-[13px] text-brand-gray-500 transition-colors hover:border-brand-blue/40 hover:text-brand-blue"
          >
            Restyle charts
          </button>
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
      {loading ? (
        <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-[90px] animate-pulse rounded-[14px] bg-white" />
          ))}
        </div>
      ) : error ? (
        <div className="rounded-[14px] border border-red-100 bg-red-50 px-5 py-4 text-[13px] text-red-600">
          {error}
        </div>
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
        <div className="rounded-[14px] bg-white p-6">
          <h2 className="text-[18px] font-bold">Giving Volume Trend</h2>
          <ChartContainer config={areaConfig} className="mt-4 h-[260px] w-full">
            <AreaChart
              data={trendData}
              margin={{ top: 10, right: 8, bottom: 4, left: 4 }}
            >
              <defs>
                <linearGradient id="sysFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#5a4fe0" stopOpacity={0.5} />
                  <stop offset="100%" stopColor="#5a4fe0" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <XAxis dataKey="month" tickLine={false} axisLine={false} tickMargin={8} tick={{ fontSize: 11 }} interval={0} />
              <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 11 }} width={40} />
              <Area type="monotone" dataKey="value" stroke="#5a4fe0" strokeWidth={2} fill="url(#sysFill)" />
            </AreaChart>
          </ChartContainer>
        </div>

        <div className="rounded-[14px] bg-white p-6">
          <h2 className="text-[18px] font-bold">Recent Activity</h2>
          <ul className="mt-4 flex flex-col gap-4">
            {activity.map((a, i) => (
              <li key={i} className="flex gap-3">
                <span className="mt-1 size-2 shrink-0 rounded-full bg-brand-blue" />
                <div>
                  <p className="text-[13px] font-medium">{a.title}</p>
                  <p className="text-[12px] text-brand-gray-500">{a.meta}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard title="Trial Tenants"    value={fmt(stats.trialTenants)}    variant="white" />
        <StatCard title="Overdue Payments" value={fmt(stats.overduePayments)} variant="white" />
        <TenantStatusPie
          active={stats.activeTenants}
          trial={stats.trialTenants}
          total={stats.totalTenants}
        />
      </div>
    </div>
  );
}

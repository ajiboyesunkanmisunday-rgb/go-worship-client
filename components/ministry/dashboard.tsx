'use client';

import { DashboardAlerts, SectionExtras } from '@/components/shared/dashboard-extras';
import { useCallback, useEffect, useState } from 'react';
import { SectionCharts } from '@/components/shared/dashboard-charts';
import { RefreshButton } from '@/components/shared/refresh-button';
import { metricNotes } from '@/lib/api/dashboard-display';
import { metricChart } from '@/lib/api/metric-chart';
import { getUnifiedDashboard, type DashboardAlert, type DashboardSection } from '@/lib/api/dashboard';
import { getTenantBranding } from '@/lib/api/tenant';
import { getProfile } from '@/lib/api/auth';
import { StatCard } from '@/components/ministry/shared';

/* Family codes → human-readable tab labels */
const FAMILY_LABELS: Record<string, string> = {
  ENGAGEMENT:            'Engagement',
  FINANCE:               'Finance',
  COMMUNICATIONS:        'Communications',
  PLATFORM:              'Platform',
  TENANT_OPERATIONS:     'Tenant Operations',
  CONTENT:               'Content',
  SECURITY:              'Security',
  GUEST_SELF_SERVICE:    'Guest Self Service',
  CUSTOMER_SELF_SERVICE: 'Customer Self Service',
  CAMPUS_OPERATIONS:     'Campus Operations',
};

const DEFAULT_FAMILIES = Object.keys(FAMILY_LABELS);

/* Section subtitles matched to DO */
const SECTION_SUBTITLES: Record<string, string> = {
  OVERVIEW:            'Authorized tenant and campus operational summary.',
  USERS:               'Authorized tenant and campus operational summary.',
  CAMPUSES:            'Authorized tenant and campus operational summary.',
  SUBSCRIPTION:        'Authorized dashboard information.',
  MEMBERS:             'Authorized tenant and campus operational summary.',
  PLATFORM_OVERVIEW:   'Current platform tenant, user, campus and session health.',
  SECURITY:            'Authentication, session, MFA and audit health.',
  TENANT_GROWTH:       'Tenants created during the selected period.',
  COMPLIANCE:          'Authentication, session, MFA and audit health.',
  AUDIT:               'Authentication, session, MFA and audit health.',
  SUBSCRIPTIONS:       'Platform subscription and invoice health.',
  TENANTS:             'Authorized tenant and campus operational summary.',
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

function formatDateRange() {
  const end = new Date();
  const start = new Date(end);
  start.setDate(start.getDate() - 30);
  const opts: Intl.DateTimeFormatOptions = { month: '2-digit', day: '2-digit', year: 'numeric' };
  return `${start.toLocaleDateString('en-US', opts)} – ${end.toLocaleDateString('en-US', opts)}`;
}

function SectionBlock({ section, lines }: { section: DashboardSection; lines: boolean }) {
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
          {section.metrics.map((m, i) => (
            <StatCard
              key={m.code}
              title={m.label}
              value={m.formattedValue || fmt(m.value)}
              variant={i === 0 ? 'blue' : 'white'}
              subtitle={metricNotes(m)}
              chart={metricChart(m, section.metrics, history)}
            />
          ))}
        </div>
      )}
      <SectionCharts section={section} lines={lines} />
      <SectionExtras section={{ ...section, breakdowns: [] }} portal="ministry" />
    </div>
  );
}

export function MinistryDashboard() {
  const [rawSections, setRawSections] = useState<DashboardSection[]>([]);
  const [alerts, setAlerts] = useState<DashboardAlert[]>([]);
  const [userName, setUserName] = useState('');
  const [orgName, setOrgName] = useState('');
  const [dashFamily, setDashFamily] = useState('TENANT_OPERATIONS');
  const [families, setFamilies] = useState<string[]>(DEFAULT_FAMILIES);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lines, setLines] = useState(false);
  const [access, setAccess] = useState<string>();
  const dateRange = formatDateRange();

  const loadFamily = useCallback(async (family: string) => {
    setLoading(true);
    setError(null);
    try {
      const u = await getUnifiedDashboard('LAST_30_DAYS', 'USD', family.toUpperCase().replace(/ /g, '_'));
      if (!u) throw new Error('Dashboard unavailable');
      if (u.adminDisplayName && !userName) setUserName(u.adminDisplayName);
      if (u.availableFamilies.length > 0) setFamilies(u.availableFamilies);
      setRawSections(u.rawSections);
      setAlerts(u.alerts);
      setAccess(u.access);
    } catch {
      setError('Dashboard data could not be loaded. Please try again.');
      setRawSections([]);
      setAccess(undefined);
    } finally {
      setLoading(false);
    }
  }, [userName]);

  useEffect(() => {
    getProfile().then((p) => {
      const name = [p.firstName, p.lastName].filter(Boolean).join(' ');
      if (name) setUserName(name);
    }).catch(() => {});

    getTenantBranding().then((b) => {
      if (b.organizationName) setOrgName(b.organizationName);
    }).catch(() => {});

    loadFamily('TENANT_OPERATIONS');
  }, [loadFamily]);

  const handleFamilyChange = (familyCode: string) => {
    setDashFamily(familyCode);
    loadFamily(familyCode);
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-bold lg:text-[32px]">
            {orgName || 'Go Worship'}
          </h1>
          {userName && (
            <p className="mt-1 text-[14px] text-brand-gray-500">Hello, {userName}</p>
          )}
          {access && <p className="mt-0.5 text-[13px] text-brand-gray-500">{access}</p>}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Dashboard view dropdown */}
          <div className="flex flex-col gap-0.5">
            <label className="text-[11px] font-medium uppercase tracking-wide text-brand-gray-400">
              Dashboard view
            </label>
            <select
              value={dashFamily}
              onChange={(e) => handleFamilyChange(e.target.value)}
              className="h-[36px] rounded-[8px] border border-[#e2e8f0] bg-white px-3 text-[13px] font-medium text-[#1a1a1a] focus:outline-none focus:ring-2 focus:ring-brand-blue/30"
            >
              {families.map((f) => (
                <option key={f} value={f}>{FAMILY_LABELS[f] ?? f}</option>
              ))}
            </select>
          </div>

          {/* Date range */}
          <div className="hidden flex-col gap-0.5 sm:flex">
            <label className="text-[11px] font-medium uppercase tracking-wide text-brand-gray-400">
              Period
            </label>
            <span className="flex h-[36px] items-center rounded-[8px] border border-[#e2e8f0] bg-white px-3 text-[13px] text-brand-gray-500">
              {dateRange}
            </span>
          </div>

          <RefreshButton onClick={() => void loadFamily(dashFamily)} busy={loading} className="mt-auto" />
        </div>
      </div>

      {/* Performance overview header */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[15px] font-semibold">Performance overview</p>
          <p className="text-[13px] text-brand-gray-500">
            Explore the measurements in your current view. Chart styles adapt to the data.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setLines((on) => !on)}
          className="flex h-[34px] items-center gap-1.5 rounded-[8px] border border-[#e2e8f0] px-3 text-[13px] font-medium text-brand-gray-500 hover:text-brand-blue"
        >
          Restyle charts
        </button>
      </div>

      <DashboardAlerts alerts={alerts} portal="ministry" />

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
            <SectionBlock key={section.type} section={section} lines={lines} />
          ))}
        </div>
      ) : (
        <div className="rounded-[14px] bg-white px-5 py-8 text-center text-[13px] text-brand-gray-500">
          No data available for this category.
        </div>
      )}
    </div>
  );
}

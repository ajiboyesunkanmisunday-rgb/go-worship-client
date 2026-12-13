/**
 * Unified dashboard helpers.
 *
 * Live backend endpoint (confirmed from production HAR):
 *   GET /api/v1/dashboard?family=PLATFORM   (system & tenant — backend infers scope from JWT)
 *
 * Response shape:
 *   { context: { userDisplayName }, availableFamilies: string[],
 *     sections: [{ type, title, description, metrics: [{ code, label, value, formattedValue, unit }], series: [...] }] }
 */

import { api } from './client';
import { accessLabel } from './dashboard-display';

type R = Record<string, unknown>;

function num(v: unknown): number {
  if (typeof v === 'number') return v;
  if (typeof v === 'string' && v) return Number(v) || 0;
  return 0;
}

function str(v: unknown, fallback = ''): string {
  if (typeof v === 'string' && v) return v;
  if (typeof v === 'number') return String(v);
  return fallback;
}

export type DashboardSection = {
  type: string;
  title: string;
  metrics: Array<{
    code: string;
    label: string;
    value: number;
    formattedValue: string;
    status?: string;
    trend?: number[];
    unit?: string;
    currency?: string;
    previousValue?: number;
    percentageChange?: number;
    supportingText?: string;
    /** The server sent no number, so `value` is not a measurement. */
    missing?: boolean;
  }>;
  series: Array<{
    code: string;
    label: string;
    chartType?: string;
    unit?: string;
    currency?: string;
    granularity?: string;
    dimension?: string;
    points: Array<{ timestamp?: string; label?: string; value: number }>;
  }>;
  breakdowns: Array<{
    code: string;
    label: string;
    unit?: string;
    currency?: string;
    items: Array<{ key: string; label: string; value: number }>;
  }>;
  tables: Array<{
    code: string;
    title: string;
    columns: Array<{ key: string; label: string }>;
    rows: Array<{ id: string; values: Record<string, unknown> }>;
    totalRows?: number;
    moreAvailable?: boolean;
  }>;
  actions: Array<{ type: string; label: string; route?: string; enabled?: boolean; disabledReason?: string }>;
};

export type DashboardAlert = {
  code: string;
  title: string;
  message: string;
  severity?: string;
  actionType?: string;
  actionRoute?: string;
};

export type UnifiedDashboardStats = {
  rawSections: DashboardSection[];
  alerts: DashboardAlert[];
  totalGiving: string;
  totalMembers: number;
  totalGroups: number;
  totalEvents: number;
  upcomingEvents: number;
  newMembers?: number;
  publishedSermons?: number;
  attendanceRecords?: number;
  totalRegistrations?: number;
  checkedIn?: number;
  uniqueAttendees?: number;
  totalTenants: number;
  activeTenants: number;
  newTenants?: number;
  totalCampuses?: number;
  totalUsers: number;
  activeUsers?: number;
  newUsers?: number;
  activeSessions?: number;
  riskySessions?: number;
  successfulAuths?: number;
  failedAuths?: number;
  lockedAccounts?: number;
  mfaEnabledUsers?: number;
  auditFailures?: number;
  trend: { label: string; value: number }[];
  availableFamilies: string[];
  adminDisplayName?: string;
  /** "Full access", "Read only" and the like. */
  access?: string;
};

const list = <T>(value: unknown): T[] => (Array.isArray(value) ? (value as T[]) : []);

const optionalNum = (value: unknown): number | undefined =>
  value === null || value === undefined || value === '' || !Number.isFinite(Number(value)) ? undefined : Number(value);

/** The dashboard's series of giving amounts over time, when it has one. */
export function givingSeries(sections: DashboardSection[]) {
  return sections
    .flatMap((section) => section.series)
    .find((s) => /GIVING|DONATION/i.test(s.code) && !/COUNT/i.test(s.code) && s.points.length > 0);
}

/** The giving amounts over time, or an empty list when the dashboard has no such series. */
export function givingTrend(sections: DashboardSection[]): { month: string; value: number }[] {
  const series = givingSeries(sections);
  return (series?.points ?? []).map((pt) => {
    const label = pt.label ?? '';
    return {
      month: /^\d{4}-\d{2}-\d{2}/.test(label)
        ? new Date(label).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
        : label,
      value: pt.value,
    };
  });
}

/** Throws when the dashboard cannot be loaded. */
export async function getUnifiedDashboard(
  period = 'LAST_30_DAYS',
  currency = 'USD',
  family?: string,
  portal: 'system' | 'tenant' = 'tenant'
): Promise<UnifiedDashboardStats> {
  // Single DashboardController at /api/v1/dashboard.
  // period and zoneId are required per the API spec.
  // Family param drives scope for all portals (system-owner, tenant, campus, customer, guest).
  const effectiveFamily = family ?? (portal === 'system' ? 'PLATFORM' : 'TENANT_OPERATIONS');
  const tz =
    typeof Intl !== 'undefined'
      ? (Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC')
      : 'UTC';
  const path = `/dashboard?period=${encodeURIComponent(period)}&zoneId=${encodeURIComponent(tz)}&family=${encodeURIComponent(effectiveFamily)}`;
  const data = await api.get<R>(path);
  if (!data || typeof data !== 'object') {
    throw new Error('Dashboard data could not be loaded.');
  }

  /* Context — admin display name */
  const context = (data['context'] as R) ?? {};
  const adminDisplayName = str(context['userDisplayName']) || undefined;

  /* Available families */
  const availableFamiliesRaw = Array.isArray(data['availableFamilies'])
    ? (data['availableFamilies'] as string[])
    : [];

  /* Sections */
  const backendSections = Array.isArray(data['sections'])
    ? (data['sections'] as R[])
    : [];

  /* Flat metric lookup (SCREAMING_SNAKE_CASE codes) */
  const metricMap = new Map<string, R>();
  for (const sec of backendSections) {
    for (const m of (Array.isArray(sec['metrics']) ? (sec['metrics'] as R[]) : [])) {
      metricMap.set(String(m['code'] ?? ''), m);
    }
  }

  const metricNum = (...codes: string[]): number => {
    for (const c of codes) {
      const m = metricMap.get(c);
      if (m !== undefined) return num(m['value']);
    }
    return 0;
  };

  /* Map to DashboardSection[] */
  const rawSections: DashboardSection[] = backendSections
    .map((sec) => {
      const series = (Array.isArray(sec['series']) ? (sec['series'] as R[]) : []).map((s) => ({
        code: str(s['code']),
        label: str(s['label']),
        chartType: str(s['chartType']) || undefined,
        unit: str(s['unit']) || undefined,
        currency: str(s['currency']) || undefined,
        granularity: str(s['granularity']) || undefined,
        dimension: str(s['dimension']) || undefined,
        points: (Array.isArray(s['points']) ? (s['points'] as R[]) : []).map((pt) => ({
          timestamp: str(pt['timestamp'] ?? pt['date'] ?? pt['label'], '') || undefined,
          label: str(pt['label'] ?? pt['timestamp'], '') || undefined,
          value: num(pt['value']),
        })),
      }));

      return {
        type: String(sec['type'] ?? sec['key'] ?? ''),
        title: String(sec['title'] ?? sec['key'] ?? ''),
        metrics: (Array.isArray(sec['metrics']) ? (sec['metrics'] as R[]) : []).map((m) => {
          const v = m['value'];
          const n = num(v);
          const unit = str(m['unit'] as unknown);
          const formatted =
            str(m['formattedValue'] as unknown) ||
            (unit === 'PERCENTAGE'
              ? `${n}%`
              : unit === 'CURRENCY'
                ? new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(n)
                : String(v ?? n));
          const code = String(m['code'] ?? '');
          const own = series.find((s) => s.code && s.code === code);

          return {
            code,
            label: String(m['label'] ?? m['code'] ?? ''),
            value: n,
            formattedValue: formatted,
            status: str(m['status'] as unknown) || undefined,
            trend: own && own.points.length > 1 ? own.points.map((pt) => pt.value) : undefined,
            unit: unit || undefined,
            currency: str(m['currency']) || undefined,
            previousValue: optionalNum(m['previousValue']),
            percentageChange: optionalNum(m['percentageChange']),
            supportingText: str(m['supportingText']) || undefined,
            missing: optionalNum(v) === undefined,
          };
        }),
        series,
        breakdowns: list<DashboardSection['breakdowns'][number]>(sec['breakdowns']).map((b) => ({
          ...b,
          items: list<DashboardSection['breakdowns'][number]['items'][number]>(b.items).map((item) => ({
            ...item,
            value: num(item.value),
          })),
        })),
        tables: list<DashboardSection['tables'][number]>(sec['tables']).map((t) => ({
          ...t,
          columns: list<DashboardSection['tables'][number]['columns'][number]>(t.columns),
          rows: list<DashboardSection['tables'][number]['rows'][number]>(t.rows),
        })),
        actions: list<DashboardSection['actions'][number]>(sec['actions']),
      };
    })
    .filter(
      (s) =>
        s.metrics.length > 0 ||
        s.series.some((sr) => sr.points.length > 0) ||
        s.breakdowns.some((b) => b.items.length > 0) ||
        s.tables.some((t) => t.rows.length > 0)
    );

  const availableFamilies =
    availableFamiliesRaw.length > 0
      ? availableFamiliesRaw
      : rawSections.map((s) => s.type).filter(Boolean);

  /* Trend from any series with points */
  let trend: { label: string; value: number }[] = [];
  outer: for (const sec of backendSections) {
    for (const series of Array.isArray(sec['series']) ? (sec['series'] as R[]) : []) {
      const points = Array.isArray((series as R)['points'])
        ? ((series as R)['points'] as R[])
        : [];
      if (points.length > 0) {
        trend = points.slice(0, 12).map((pt) => {
          const ts = str(pt['timestamp'] ?? pt['date'] ?? pt['label'], '');
          const label = ts
            ? ts.includes('-')
              ? new Date(ts).toLocaleDateString('en-US', { month: 'short' })
              : ts
            : str(pt['label'] as unknown);
          return { label, value: num(pt['value']) };
        });
        if (trend.length) break outer;
      }
    }
  }

  /* Giving total */
  const rawGiving =
    metricMap.get('TOTAL_GIVING')?.['value'] ??
    metricMap.get('DONATION_TOTAL')?.['value'] ??
    metricMap.get('RECEIVED_DONATIONS')?.['value'];
  const totalGiving =
    rawGiving === undefined || rawGiving === null
      ? '—'
      : new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(num(rawGiving));

  return {
    rawSections,
    alerts: list<DashboardAlert>(data['alerts']),
    totalGiving,
    totalMembers: metricNum('ACTIVE_USERS', 'TOTAL_USERS'),
    totalGroups: 0,
    totalEvents: metricNum('EVENTS_IN_PERIOD', 'EVENTS'),
    upcomingEvents: metricNum('UPCOMING_EVENTS'),
    newMembers: metricNum('NEW_USERS') || undefined,
    publishedSermons: metricNum('PUBLISHED_SERMONS') || undefined,
    attendanceRecords: metricNum('ATTENDANCE_RECORDS') || undefined,
    totalRegistrations: metricNum('REGISTRATIONS') || undefined,
    checkedIn: metricNum('CHECKED_IN') || undefined,
    uniqueAttendees: metricNum('UNIQUE_ATTENDEES') || undefined,
    totalTenants: metricNum('TOTAL_TENANTS'),
    activeTenants: metricNum('ACTIVE_TENANTS'),
    newTenants: metricNum('NEW_TENANTS') || undefined,
    totalCampuses: metricNum('TOTAL_CAMPUSES') || undefined,
    totalUsers: metricNum('ACTIVE_USERS', 'NEW_USERS'),
    activeUsers: metricNum('ACTIVE_USERS') || undefined,
    newUsers: metricNum('NEW_USERS') || undefined,
    activeSessions: metricNum('ACTIVE_SESSIONS') || undefined,
    riskySessions: metricNum('RISKY_SESSIONS') || undefined,
    successfulAuths: metricNum('SUCCESSFUL_AUTHENTICATIONS') || undefined,
    failedAuths: metricNum('FAILED_AUTHENTICATIONS') || undefined,
    lockedAccounts: metricNum('LOCKED_ACCOUNTS') || undefined,
    mfaEnabledUsers: metricNum('MFA_ENABLED_USERS') || undefined,
    auditFailures: metricNum('AUDIT_FAILURES') || undefined,
    trend,
    availableFamilies,
    adminDisplayName,
    access: accessLabel(context),
  };
}

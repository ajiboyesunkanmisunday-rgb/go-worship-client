import type { UnifiedDashboardStats } from './dashboard';

/** The figure for the first of `codes` the dashboard returned, or a dash when it returned none. */
export function metricValue(dashboard: UnifiedDashboardStats | undefined, ...codes: string[]): string {
  const metrics = dashboard?.rawSections.flatMap((section) => section.metrics) ?? [];
  for (const code of codes) {
    const metric = metrics.find((m) => m.code === code);
    if (metric) return metric.formattedValue;
  }
  return '—';
}

/** Monthly totals of the attendance series, or null when the dashboard has no dated one. */
export function attendanceByMonth(dashboard: UnifiedDashboardStats): { month: string; value: number }[] | null {
  const points = dashboard.rawSections
    .flatMap((section) => section.series)
    .find((series) => series.code.includes('ATTENDANCE') && !series.code.includes('RATE'))?.points;
  if (!points?.length) return null;

  const totals = new Map<string, number>();
  for (const point of points) {
    const date = new Date(point.timestamp ?? '');
    if (Number.isNaN(date.getTime())) return null;
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    totals.set(key, (totals.get(key) ?? 0) + point.value);
  }

  return [...totals]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, value]) => ({
      month: new Date(`${key}-01T00:00`).toLocaleDateString('en-US', { month: 'short' }),
      value,
    }));
}

const RANGE_DATE = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

export function last12MonthsLabel(): string {
  const end = new Date();
  const start = new Date(end);
  start.setFullYear(start.getFullYear() - 1);
  return `${RANGE_DATE.format(start)} – ${RANGE_DATE.format(end)}`;
}

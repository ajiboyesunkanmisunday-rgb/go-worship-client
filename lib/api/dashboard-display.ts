import type { DashboardSection } from './dashboard';

export type ChartView = 'columns' | 'bars' | 'line' | 'area' | 'donut';

export const CHART_VIEW_LABELS: Record<ChartView, string> = {
  columns: 'Columns',
  bars: 'Bars',
  line: 'Line',
  area: 'Area',
  donut: 'Donut',
};

export type ChartData = {
  id: string;
  title: string;
  unit?: string;
  currency?: string;
  /** Figures over time, parts of a category, or different metrics side by side. */
  source: 'time' | 'category' | 'comparison';
  /** The view the server asked for. */
  preferred?: ChartView;
  points: { label: string; value: number }[];
};

const TIME_DIMENSION = /^(TIME|HOUR|DAY|WEEK|MONTH|QUARTER|YEAR)$/;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}/;
const SERVER_VIEWS: Record<string, ChartView> = {
  BAR: 'columns',
  HORIZONTAL_BAR: 'bars',
  LINE: 'line',
  AREA: 'area',
  PIE: 'donut',
  DONUT: 'donut',
};
/** Adding these up means nothing, so they have no shares of a whole. */
const NOT_ADDITIVE = /PERCENTAGE|RATIO|SCORE|DURATION/;
const NOT_COMPARABLE = new Set(['TEXT', 'BOOLEAN', 'DATE', 'DATE_TIME', 'NOT_APPLICABLE']);
const SUFFIXES: Record<string, string> = {
  DURATION_MILLISECONDS: 'ms',
  DURATION_SECONDS: 'sec',
  DURATION_MINUTES: 'min',
  DURATION_HOURS: 'hr',
  DURATION_DAYS: 'days',
  BYTES: 'bytes',
  KILOBYTES: 'KB',
  MEGABYTES: 'MB',
  GIGABYTES: 'GB',
};
const UNIT_NAMES: Record<string, string> = {
  COUNT: 'counts',
  PERCENTAGE: 'percentages',
  RATIO: 'ratios',
  SCORE: 'scores',
};

export function formatAmount(value: number, unit?: string, currency?: string): string {
  if (unit === 'CURRENCY' && currency && /^[A-Z]{3}$/.test(currency)) {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(value);
  }
  const amount = value.toLocaleString('en-US', { maximumFractionDigits: 2 });
  if (unit === 'PERCENTAGE') return `${amount}%`;
  const suffix = unit ? SUFFIXES[unit] : undefined;
  return suffix ? `${amount} ${suffix}` : amount;
}

function dateLabel(iso: string, granularity?: string): string {
  const options: Intl.DateTimeFormatOptions =
    granularity === 'MONTH' || granularity === 'QUARTER' || granularity === 'YEAR'
      ? { month: 'short', year: 'numeric' }
      : { month: 'short', day: 'numeric', ...(granularity === 'HOUR' ? { hour: 'numeric' } : {}) };
  // A date without a time is read as midnight UTC, so it has to be shown in UTC.
  if (iso.length === 10) options.timeZone = 'UTC';
  return new Date(iso).toLocaleString('en-US', options);
}

export function seriesCharts(section: DashboardSection): ChartData[] {
  return section.series.flatMap((series, index) => {
    if (series.points.length === 0) return [];
    const dated = series.points.every((point) => ISO_DATE.test(point.timestamp ?? ''));
    const dimension = series.dimension && series.dimension !== 'NONE' ? series.dimension : undefined;
    const overTime = dimension ? TIME_DIMENSION.test(dimension) : dated;
    const ordered =
      overTime && dated
        ? [...series.points].sort((a, b) => Date.parse(a.timestamp!) - Date.parse(b.timestamp!))
        : series.points;

    return [
      {
        id: `${section.type}-series-${index}-${series.code}`,
        title: series.label || section.title,
        unit: series.unit,
        currency: series.currency,
        source: overTime ? ('time' as const) : ('category' as const),
        preferred: SERVER_VIEWS[series.chartType ?? ''],
        points: ordered.map((point) => {
          const given = point.label && !ISO_DATE.test(point.label) ? point.label : undefined;
          const at = point.timestamp ?? '';
          return {
            label: given ?? (ISO_DATE.test(at) ? dateLabel(at, series.granularity) : at),
            value: point.value,
          };
        }),
      },
    ];
  });
}

export function breakdownCharts(section: DashboardSection): ChartData[] {
  return section.breakdowns.flatMap((breakdown, index) =>
    breakdown.items.length === 0
      ? []
      : [
          {
            id: `${section.type}-breakdown-${index}-${breakdown.code}`,
            title: breakdown.label,
            unit: breakdown.unit,
            currency: breakdown.currency,
            source: 'category' as const,
            points: breakdown.items.map((item) => ({ label: item.label, value: item.value })),
          },
        ]
  );
}

/** One chart for each unit that two or more of the section's metrics are measured in. */
export function comparisonCharts(section: DashboardSection): ChartData[] {
  const groups = new Map<string, DashboardSection['metrics']>();
  for (const metric of section.metrics) {
    if (!metric.unit || NOT_COMPARABLE.has(metric.unit) || metric.missing) continue;
    if (metric.status === 'NOT_AVAILABLE' || metric.status === 'UNAVAILABLE') continue;
    const key = `${metric.unit}|${metric.currency ?? ''}`;
    groups.set(key, [...(groups.get(key) ?? []), metric]);
  }

  return [...groups.entries()]
    .filter(([, metrics]) => metrics.length > 1)
    .map(([key, metrics]) => {
      const { unit, currency } = metrics[0];
      const name =
        unit === 'CURRENCY'
          ? `${currency ?? ''} amounts`.trim()
          : (UNIT_NAMES[unit!] ?? `figures (${SUFFIXES[unit!] ?? unit!.toLowerCase()})`);
      return {
        id: `${section.type}-compare-${key}`,
        title: `${section.title}: ${name} compared`,
        unit,
        currency,
        source: 'comparison' as const,
        points: metrics.map((metric) => ({ label: metric.label, value: metric.value })),
      };
    });
}

/** The chart types that make sense for these figures. */
export function chartViews(chart: ChartData): ChartView[] {
  // Metrics can count the same things twice, so they are never shown as shares.
  if (chart.source === 'comparison') return ['bars', 'columns'];

  const values = chart.points.map((point) => point.value);
  const shares =
    values.length <= 8 &&
    values.every((value) => value >= 0) &&
    values.some((value) => value > 0) &&
    !NOT_ADDITIVE.test(chart.unit ?? '');

  if (chart.source === 'category') return shares ? ['bars', 'columns', 'donut'] : ['bars', 'columns'];

  const views: ChartView[] = ['columns', 'bars', 'line', 'area'];
  return shares && chart.preferred === 'donut' ? [...views, 'donut'] : views;
}

/** The view shown until the reader chooses one; `lines` draws figures over time as lines. */
export function defaultView(chart: ChartData, lines = false): ChartView {
  if (lines && chart.source === 'time') return 'line';
  if (chart.preferred && chartViews(chart).includes(chart.preferred)) return chart.preferred;
  return chart.source === 'time' ? 'columns' : 'bars';
}

/** The change, previous figure and explanation sent with a metric, when there are any. */
export function metricNotes(
  metric: DashboardSection['metrics'][number],
  currency = 'USD'
): string | undefined {
  const notes: string[] = [];
  const change = metric.percentageChange;
  if (change !== undefined) {
    const size = Math.abs(change).toLocaleString('en-US', { maximumFractionDigits: 1 });
    notes.push(change === 0 ? 'No change' : `${change > 0 ? 'Up' : 'Down'} ${size}%`);
  }
  if (metric.previousValue !== undefined) {
    notes.push(`Previous: ${formatAmount(metric.previousValue, metric.unit, metric.currency ?? currency)}`);
  }
  if (metric.supportingText) notes.push(metric.supportingText);
  return notes.join(' · ') || undefined;
}

/** What the signed-in account may do, from the dashboard's context; undefined when it does not say. */
export function accessLabel(context: { readOnly?: unknown; accessMode?: unknown }): string | undefined {
  const mode = String(context.accessMode ?? '');
  if (context.readOnly === true || /READ_?ONLY/.test(mode)) return 'Read only';
  if (mode === 'NO_ACCESS') return 'No access';
  if (mode === 'MINIMAL_ACCESS') return 'Limited access';
  if (context.readOnly === false || /^FULL/.test(mode)) return 'Full access';
  return undefined;
}

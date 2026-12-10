export type ChartMetric = { code: string; label: string; value: number; formattedValue: string };

export type MetricChart =
  /** `part` out of `whole`, drawn as a ring. */
  | { kind: 'share'; part: number; whole: number; caption: string }
  /** The metric beside a related one, drawn as two bars. */
  | { kind: 'compare'; value: number; other: { label: string; value: number } }
  /** The metric's section over time, drawn as columns. */
  | { kind: 'history'; points: number[] };

/** Metrics that count some of another metric: the code of the whole and what it counts. */
const PART_OF: Record<string, [whole: string, noun: string]> = {
  ACTIVE_TENANTS: ['TOTAL_TENANTS', 'tenants'],
  NEW_TENANTS: ['TOTAL_TENANTS', 'tenants'],
  ACTIVE_SUBSCRIPTIONS: ['TOTAL_SUBSCRIPTIONS', 'subscriptions'],
  TRIALING_SUBSCRIPTIONS: ['TOTAL_SUBSCRIPTIONS', 'subscriptions'],
  PAST_DUE_SUBSCRIPTIONS: ['TOTAL_SUBSCRIPTIONS', 'subscriptions'],
  SUSPENDED_SUBSCRIPTIONS: ['TOTAL_SUBSCRIPTIONS', 'subscriptions'],
  RISKY_SESSIONS: ['ACTIVE_SESSIONS', 'sessions'],
  CHECKED_IN: ['REGISTRATIONS', 'registrations'],
  SUCCESSFUL_DELIVERIES: ['TOTAL_RECIPIENTS', 'recipients'],
  FAILED_DELIVERIES: ['TOTAL_RECIPIENTS', 'recipients'],
  PENDING_DELIVERIES: ['TOTAL_RECIPIENTS', 'recipients'],
  COMPLETED_CAMPAIGNS: ['CAMPAIGNS', 'campaigns'],
};

/** Totals drawn as the share of them that is active. */
const ACTIVE_PART: Record<string, string> = {
  TOTAL_TENANTS: 'ACTIVE_TENANTS',
  TOTAL_SUBSCRIPTIONS: 'ACTIVE_SUBSCRIPTIONS',
};

/** Metrics with no whole, and the metric each is usually read against. */
const COMPARE_WITH: Record<string, string> = {
  TOTAL_CAMPUSES: 'TOTAL_TENANTS',
  ACTIVE_USERS: 'NEW_USERS',
  NEW_USERS: 'ACTIVE_USERS',
  ACTIVE_SESSIONS: 'RISKY_SESSIONS',
  UPCOMING_EVENTS: 'EVENTS_IN_PERIOD',
  SUCCESSFUL_AUTHENTICATIONS: 'FAILED_AUTHENTICATIONS',
  FAILED_AUTHENTICATIONS: 'SUCCESSFUL_AUTHENTICATIONS',
};

const isCount = (m: ChartMetric) => /^[\d,]+$/.test(m.formattedValue);

/**
 * The chart for one dashboard metric, using only figures the dashboard returned.
 * Null when the metric is not a number or there is nothing to set it against.
 */
export function metricChart(
  metric: ChartMetric,
  section: ChartMetric[],
  history: number[] = []
): MetricChart | null {
  if (metric.formattedValue.endsWith('%')) {
    return { kind: 'share', part: metric.value, whole: 100, caption: 'of 100%' };
  }
  if (!isCount(metric)) return null;

  const find = (code: string | undefined) => section.find((m) => m.code === code);

  const partOf = PART_OF[metric.code];
  const whole = find(partOf?.[0]);
  if (partOf && whole) {
    return { kind: 'share', part: metric.value, whole: whole.value, caption: `of ${whole.value.toLocaleString('en-US')} ${partOf[1]}` };
  }

  const active = find(ACTIVE_PART[metric.code]);
  if (active) {
    return { kind: 'share', part: active.value, whole: metric.value, caption: `${active.value.toLocaleString('en-US')} active` };
  }

  const others = section.filter((m) => m.code !== metric.code && isCount(m));
  const other = find(COMPARE_WITH[metric.code]) ?? others.sort((a, b) => b.value - a.value)[0];
  if (other) {
    return { kind: 'compare', value: metric.value, other: { label: other.label, value: other.value } };
  }

  return history.length > 1 ? { kind: 'history', points: history } : null;
}

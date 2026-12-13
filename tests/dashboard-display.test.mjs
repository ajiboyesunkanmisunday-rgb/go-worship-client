import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  accessLabel,
  breakdownCharts,
  chartViews,
  comparisonCharts,
  defaultView,
  headlineMetrics,
  metricCaption,
  metricNotes,
  seriesCharts,
} from '../lib/api/dashboard-display.ts';

const metric = (label, value, unit, extra = {}) => ({
  code: label,
  label,
  value,
  formattedValue: String(value),
  unit,
  ...extra,
});

const section = (parts) => ({
  type: 'OVERVIEW',
  title: 'Overview',
  metrics: [],
  series: [],
  breakdowns: [],
  tables: [],
  actions: [],
  ...parts,
});

test('keeps each series apart, labelled and in time order', () => {
  const at = (day, value) => ({ timestamp: `2026-09-${day}`, label: `2026-09-${day}`, value });
  const charts = seriesCharts(
    section({
      series: [
        { code: 'NEW_USERS', label: 'New users', granularity: 'DAY', points: [at('02', 4), at('01', 2)] },
        { code: 'ROLES', label: 'Users by role', dimension: 'ROLE', points: [{ timestamp: 'Admin', label: 'Admin', value: 3 }] },
      ],
    })
  );
  assert.deepEqual(charts.map((c) => [c.title, c.source]), [['New users', 'time'], ['Users by role', 'category']]);
  assert.deepEqual(charts[0].points, [{ label: 'Sep 1', value: 2 }, { label: 'Sep 2', value: 4 }]);
  assert.deepEqual(chartViews(charts[0]), ['columns', 'bars', 'line', 'area']);
  assert.equal(defaultView(charts[0]), 'columns');
  assert.equal(defaultView(charts[0], true), 'line');
  assert.deepEqual(chartViews(charts[1]), ['bars', 'columns', 'donut']);
  assert.equal(defaultView(charts[1], true), 'bars');
});

test('offers no donut when the parts cannot be added up', () => {
  const [chart] = breakdownCharts(
    section({ breakdowns: [{ code: 'RATE', label: 'Rate by fund', unit: 'PERCENTAGE', items: [{ key: 'a', label: 'A', value: 50 }] }] })
  );
  assert.deepEqual(chartViews(chart), ['bars', 'columns']);
});

test('compares only metrics that share a unit and currency', () => {
  const charts = comparisonCharts(
    section({
      metrics: [
        metric('Members', 10, 'COUNT'),
        metric('Guests', 4, 'COUNT'),
        metric('Unknown', 0, 'COUNT', { missing: true }),
        metric('Dollar gifts', 20, 'CURRENCY', { currency: 'USD' }),
        metric('Naira gifts', 900, 'CURRENCY', { currency: 'NGN' }),
        metric('Attendance rate', 80, 'PERCENTAGE'),
        metric('Plan', 0, 'TEXT'),
        metric('Status', 0, 'TEXT'),
      ],
    })
  );
  assert.equal(charts.length, 1);
  assert.equal(charts[0].title, 'Overview: counts compared');
  assert.deepEqual(charts[0].points.map((p) => p.label), ['Members', 'Guests']);
  assert.deepEqual(chartViews(charts[0]), ['bars', 'columns']);
});

test('shows the change, previous figure and supporting text only when sent', () => {
  assert.equal(metricNotes(metric('Members', 10, 'COUNT')), undefined);
  assert.equal(
    metricNotes(metric('Members', 10, 'COUNT', { percentageChange: -12.34, previousValue: 1200, supportingText: 'Active members' })),
    'Down 12.3% · Previous: 1,200 · Active members'
  );
  assert.equal(
    metricNotes(metric('Gifts', 5, 'CURRENCY', { currency: 'USD', previousValue: 0, percentageChange: 0 })),
    'No change · Previous: $0.00'
  );
});

test('names the access level from the dashboard context', () => {
  assert.equal(accessLabel({ readOnly: true, accessMode: 'FULL_ACCESS' }), 'Read only');
  assert.equal(accessLabel({ readOnly: false, accessMode: 'FULL_ACCESS' }), 'Full access');
  assert.equal(accessLabel({ readOnly: false, accessMode: 'MINIMAL_ACCESS' }), 'Limited access');
  assert.equal(accessLabel({}), undefined);
});

const count = (code, label, value, extra = {}) => ({ code, label, value, formattedValue: String(value), ...extra });
const platform = [
  count('TOTAL_TENANTS', 'Total tenants', 6),
  count('ACTIVE_TENANTS', 'Active tenants', 5),
  count('NEW_USERS', 'New users', 2),
  count('ACTIVE_USERS', 'Active users', 9),
  count('TOTAL_CAMPUSES', 'Total campuses', 2),
];
const captionFor = (code) => metricCaption(platform.find((m) => m.code === code), platform);

test('captions a figure with the whole, the active part or the related figure', () => {
  assert.equal(captionFor('ACTIVE_TENANTS'), 'of 6 tenants');
  assert.equal(captionFor('TOTAL_TENANTS'), '5 active');
  assert.equal(captionFor('ACTIVE_USERS'), 'New users: 2');
});

test('sets a figure against nothing unrelated', () => {
  assert.equal(captionFor('TOTAL_CAMPUSES'), undefined);
});

test('prefers what the server says about a figure', () => {
  const growing = count('ACTIVE_TENANTS', 'Active tenants', 5, { percentageChange: 40 });
  assert.equal(metricCaption(growing, [platform[0], growing]), 'Up 40%');
});

test('heads a dashboard with the preferred figures, then the others as sent', () => {
  const sections = [{ type: 'A', metrics: platform.slice(0, 3) }, { type: 'B', metrics: platform.slice(2) }];
  const codes = headlineMetrics(sections, ['ACTIVE_USERS', 'NOT_SENT', 'ACTIVE_TENANTS']).map((h) => h.metric.code);
  assert.deepEqual(codes, ['ACTIVE_USERS', 'ACTIVE_TENANTS', 'TOTAL_TENANTS', 'NEW_USERS']);
});

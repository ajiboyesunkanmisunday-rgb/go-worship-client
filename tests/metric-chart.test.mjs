import assert from 'node:assert/strict';
import { test } from 'node:test';
import { metricChart } from '../lib/api/metric-chart.ts';

const metric = (code, label, value, formattedValue = String(value)) => ({ code, label, value, formattedValue });

const platform = [
  metric('TOTAL_TENANTS', 'Total tenants', 6),
  metric('ACTIVE_TENANTS', 'Active tenants', 5),
  metric('TOTAL_CAMPUSES', 'Total campuses', 2),
  metric('ACTIVE_SESSIONS', 'Active sessions', 3),
  metric('RISKY_SESSIONS', 'Risky sessions', 0),
];
const chartFor = (code) => metricChart(platform.find((m) => m.code === code), platform);

test('draws a count as its share of the whole', () => {
  assert.deepEqual(chartFor('ACTIVE_TENANTS'), { kind: 'share', part: 5, whole: 6, caption: 'of 6 tenants' });
});

test('draws a total as the share of it that is active', () => {
  assert.deepEqual(chartFor('TOTAL_TENANTS'), { kind: 'share', part: 5, whole: 6, caption: '5 active' });
});

test('compares a metric that has no whole with its related metric', () => {
  assert.deepEqual(chartFor('TOTAL_CAMPUSES'), { kind: 'compare', value: 2, other: { label: 'Total tenants', value: 6 } });
});

test('draws a percentage out of one hundred', () => {
  const rate = metric('DELIVERY_RATE', 'Delivery rate', 87.5, '87.50%');
  assert.deepEqual(metricChart(rate, [rate]), { kind: 'share', part: 87.5, whole: 100, caption: 'of 100%' });
});

test('uses the history of a section that has a single metric', () => {
  const created = metric('TENANTS_CREATED', 'Tenants created', 4);
  assert.deepEqual(metricChart(created, [created], [1, 3]), { kind: 'history', points: [1, 3] });
  assert.equal(metricChart(created, [created]), null);
});

test('draws nothing for text or money', () => {
  assert.equal(metricChart(metric('ACCESS_MODE', 'Account access', 0, 'Full'), platform), null);
  assert.equal(metricChart(metric('REVENUE', 'Revenue', 10, 'USD 10.00'), platform), null);
});

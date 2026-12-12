import assert from 'node:assert/strict';
import { test } from 'node:test';
import { pageSummary, sortRows } from '../lib/table-view.ts';

const rows = [
  { sortValues: ['grace 10', '2026-03-01T00:00:00Z'] },
  { sortValues: ['Grace 9', '2026-01-01T00:00:00Z'] },
  { sortValues: ['Bethel', ''] },
];
const names = (list) => list.map((row) => row.sortValues[0]);

test('sorts in both directions without changing the list given', () => {
  assert.deepEqual(names(sortRows(rows, 0, false)), ['Bethel', 'Grace 9', 'grace 10']);
  assert.deepEqual(names(sortRows(rows, 0, true)), ['grace 10', 'Grace 9', 'Bethel']);
  assert.equal(rows[0].sortValues[0], 'grace 10');
});

test('sorts dates sent by the server oldest first', () => {
  assert.deepEqual(names(sortRows(rows, 1, false)), ['Bethel', 'Grace 9', 'grace 10']);
});

test('states the total and the page', () => {
  assert.equal(pageSummary(1, 'tenant', 0, 1), '1 tenant · Page 1 of 1');
  assert.equal(pageSummary(26, 'tenant', 1, 3), '26 tenants · Page 2 of 3');
});

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { invoiceDate, monthYear, monthYearOptions, UNDATED } from '../lib/invoice-view.ts';

test('an invoice belongs to the month it was issued, else the month its period starts', () => {
  assert.equal(invoiceDate({ issuedAt: '2026-12-15T12:00:00Z', billingPeriodStart: '2026-11-15T12:00:00Z' }), '2026-12-15T12:00:00Z');
  assert.equal(invoiceDate({ billingPeriodStart: '2026-11-15T12:00:00Z' }), '2026-11-15T12:00:00Z');
  assert.equal(invoiceDate({ createdAt: '2026-10-15T12:00:00Z' }), '2026-10-15T12:00:00Z');
  assert.equal(invoiceDate({}), undefined);
});

test('a date is written as its month and year', () => {
  assert.equal(monthYear('2026-12-15T12:00:00Z'), 'December 2026');
  assert.equal(monthYear('2025-01-15T12:00:00Z'), 'January 2025');
});

test('a missing or unreadable date is called undated', () => {
  assert.equal(monthYear(undefined), UNDATED);
  assert.equal(monthYear('not a date'), UNDATED);
});

test('months are listed once, newest first, with undated last', () => {
  const options = monthYearOptions([
    '2026-10-15T12:00:00Z',
    undefined,
    '2026-12-02T12:00:00Z',
    '2025-12-20T12:00:00Z',
    '2026-12-28T12:00:00Z',
  ]);
  assert.deepEqual(options, ['December 2026', 'October 2026', 'December 2025', UNDATED]);
});

test('the same month in different years stays separate', () => {
  assert.deepEqual(monthYearOptions(['2025-03-10T12:00:00Z', '2026-03-10T12:00:00Z']), ['March 2026', 'March 2025']);
});

test('the Invoices tab filters by month and year and shows each invoice in a pop-up', () => {
  const page = readFileSync(new URL('../app/system/(portal)/plans/page.tsx', import.meta.url), 'utf8');
  assert.match(page, /const TABS = \['Plans', 'Features', 'Subscriptions', 'Invoices'\]/);
  assert.match(page, /filterOptions=\{invoiceMonths\}/);
  assert.match(page, /filterAll="All months"/);
  assert.match(page, /View invoice/);
});

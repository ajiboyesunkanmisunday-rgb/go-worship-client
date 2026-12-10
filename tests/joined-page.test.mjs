import assert from 'node:assert/strict';
import { test } from 'node:test';
import { joinedPage } from '../lib/api/joined-page.ts';

const list = (prefix, total, fetched = total) => ({
  content: Array.from({ length: fetched }, (_, i) => `${prefix}${i + 1}`),
  totalElements: total,
});

test('a page can span the end of one list and the start of the next', () => {
  const result = joinedPage([list('active', 3), list('trial', 4)], 1, 2);

  assert.deepEqual(result.content, ['active3', 'trial1']);
  assert.equal(result.totalElements, 7);
  assert.equal(result.totalPages, 4);
});

test('counts entries that were not fetched', () => {
  const result = joinedPage([list('active', 90, 25), list('trial', 5)], 0, 25);

  assert.equal(result.content.length, 25);
  assert.equal(result.totalElements, 95);
});

test('empty lists make an empty page', () => {
  assert.deepEqual(joinedPage([{}, list('trial', 0)], 0, 25), {
    content: [],
    totalElements: 0,
    totalPages: 0,
  });
});

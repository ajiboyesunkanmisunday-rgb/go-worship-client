import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

test('chart parts are not wrapped in a fragment, which would leave them undrawn', () => {
  const source = readFileSync(new URL('../components/shared/dashboard-charts.tsx', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /<>/);
});

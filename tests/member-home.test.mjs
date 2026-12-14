import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';

test('the member home welcomes the member to their church, not to the platform', () => {
  const home = readFileSync('components/home/analytics.tsx', 'utf8');
  assert.doesNotMatch(home, /Go-Worship/);
  assert.match(home, /Welcome to \{church\}/);
});

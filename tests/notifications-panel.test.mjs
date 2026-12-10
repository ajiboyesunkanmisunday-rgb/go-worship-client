import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('the notifications panel spans the screen on a phone', () => {
  const source = readFileSync('components/shared/notifications-bell.tsx', 'utf8');
  assert.match(source, /'fixed inset-x-4 /);
  assert.match(source, /sm:absolute /);
});

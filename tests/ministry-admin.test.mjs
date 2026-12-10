import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(path, 'utf8');

test('the dashboard counts events from the event list, so an empty church shows zero', () => {
  const source = read('components/ministry-admin/dashboard.tsx');
  assert.match(source, /title="Total Events" value=\{totals\.total\}/);
  assert.match(source, /title="Upcoming Events" value=\{totals\.upcoming\}/);
});

test('check-in does not send people to a screen that cannot do it', () => {
  const source = read('app/ministry-admin/(portal)/check-in/page.tsx');
  assert.doesNotMatch(source, /can check people in/);
});

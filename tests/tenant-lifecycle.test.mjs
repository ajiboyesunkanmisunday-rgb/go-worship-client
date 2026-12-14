import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { tenantLifecycleActions } from '../lib/tenant-lifecycle.ts';

test('an active tenant can be suspended and a suspended one activated', () => {
  assert.deepEqual(tenantLifecycleActions('grace', 'Active'), ['suspend']);
  assert.deepEqual(tenantLifecycleActions('grace', 'Trial'), ['suspend']);
  assert.deepEqual(tenantLifecycleActions('grace', 'Suspended'), ['activate']);
  assert.deepEqual(tenantLifecycleActions('grace', 'Pending'), ['activate', 'suspend']);
});

test('the platform tenant and a deleted tenant get neither', () => {
  for (const status of ['Active', 'Suspended']) assert.deepEqual(tenantLifecycleActions('system', status), []);
  assert.deepEqual(tenantLifecycleActions('grace', 'Deleted'), []);
});

test('only the actions the API can complete are offered', () => {
  const api = readFileSync('lib/api/system.ts', 'utf8');
  assert.match(api, /\/suspend\$\{reason/);
  assert.match(api, /\/activate`/);
  assert.doesNotMatch(api, /soft-delete/);
});

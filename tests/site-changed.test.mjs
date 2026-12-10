import { test } from 'node:test';
import assert from 'node:assert/strict';
import { changesSite } from '../lib/api/site-changed.ts';

test('saving a brand or template refreshes the site', () => {
  assert.ok(changesSite('PUT', 'system/branding'));
  assert.ok(changesSite('POST', 'system/branding/activate'));
  assert.ok(changesSite('POST', 'tenant/site-templates/abc/publish'));
  assert.ok(changesSite('POST', 'auth/mfa/verify'));
});

test('reading, or saving something else, does not', () => {
  assert.ok(!changesSite('GET', 'system/branding'));
  assert.ok(!changesSite('POST', 'tenant/admin/users/customers'));
});

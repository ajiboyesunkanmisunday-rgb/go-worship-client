import { test } from 'node:test';
import assert from 'node:assert/strict';
import { siteContextType } from '../lib/api/site-context-type.ts';

test('a church reply without a tenant ID is a church site', () => {
  assert.equal(siteContextType({ domain: 'qa-test-church', systemOwner: false }), 'TENANT');
});

test('the platform reply is the platform site', () => {
  assert.equal(siteContextType({ domain: 'system', systemOwner: true }), 'SYSTEM_OWNER');
});

test('a reply that names neither is unknown', () => {
  assert.equal(siteContextType({}), 'UNKNOWN');
});

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { provisionedDnsRecords } from '../lib/dns-records.ts';

const record = { type: 'TXT', name: '_goworship.church.org', value: 'verify=abc' };

test('reads the DNS records of a church created with its own domain', () => {
  const response = { ok: true, data: { customDomain: { requiredDnsRecords: [record] } } };

  assert.deepEqual(provisionedDnsRecords(response), [record]);
});

test('finds none for a hosted address or an unexpected response', () => {
  assert.deepEqual(provisionedDnsRecords({ ok: true, data: { customDomain: null } }), []);
  assert.deepEqual(provisionedDnsRecords({ ok: true }), []);
  assert.deepEqual(provisionedDnsRecords(undefined), []);
  assert.deepEqual(provisionedDnsRecords({ data: { customDomain: { requiredDnsRecords: [null, { type: 'A' }] } } }), []);
});

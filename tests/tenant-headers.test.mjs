import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { afterEach, test } from 'node:test';
import { tenantHeaders } from '../lib/api/tenant-headers.ts';

const before = process.env.LOGIN_HMAC_SECRET;
afterEach(() => {
  if (before === undefined) delete process.env.LOGIN_HMAC_SECRET;
  else process.env.LOGIN_HMAC_SECRET = before;
});

test('names the church and signs the request for the path it is sent to', () => {
  process.env.LOGIN_HMAC_SECRET = 'test-only-secret';
  const headers = tenantHeaders('church-1', '/api/v1/auth/google');
  const canonical = `church-1|${headers['X-Tenant-Timestamp']}|${headers['X-Tenant-Nonce']}|POST|/api/v1/auth/google`;

  assert.equal(headers['X-Tenant-Id'], 'church-1');
  assert.equal(headers['X-Tenant-Signature'], createHmac('sha256', 'test-only-secret').update(canonical).digest('base64'));
});

test('sends only the church when there is no signing secret', () => {
  delete process.env.LOGIN_HMAC_SECRET;

  assert.deepEqual(tenantHeaders('church-1', '/api/v1/auth/login'), { 'X-Tenant-Id': 'church-1' });
});

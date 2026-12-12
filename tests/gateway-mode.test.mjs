import assert from 'node:assert/strict';
import { test } from 'node:test';
import { gatewayModeSummary } from '../lib/gateway-mode.ts';

const answer = {
  environment: 'SANDBOX',
  accountStatus: 'ACTIVE',
  testMode: 'ACTIVE',
  environmentConsistent: true,
  source: 'QUERY_API',
  checkedAt: '2026-12-01T10:00:00Z',
};

test('shows what the gateway reports', () => {
  assert.deepEqual(gatewayModeSummary(answer, 'SANDBOX'), {
    account: 'Active',
    testMode: 'On',
    mismatch: false,
    checkedAt: answer.checkedAt,
  });
  assert.equal(gatewayModeSummary({ ...answer, testMode: 'INACTIVE' }, 'SANDBOX').testMode, 'Off');
  assert.equal(gatewayModeSummary({ ...answer, environmentConsistent: false }, 'SANDBOX').mismatch, true);
});

test('reports nothing as verified without a gateway answer for this environment', () => {
  const unverified = { account: 'Not verified', testMode: 'Not verified', mismatch: false, checkedAt: undefined };
  assert.deepEqual(gatewayModeSummary(undefined, 'SANDBOX'), unverified);
  assert.deepEqual(gatewayModeSummary({ ...answer, source: 'CONFIGURATION' }, 'SANDBOX'), unverified);
  assert.deepEqual(gatewayModeSummary(answer, 'PRODUCTION'), unverified);
  assert.equal(gatewayModeSummary({ ...answer, testMode: 'UNKNOWN', environmentConsistent: false }, 'SANDBOX').mismatch, false);
});

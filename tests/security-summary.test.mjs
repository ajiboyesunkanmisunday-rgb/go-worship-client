import assert from 'node:assert/strict';
import { test } from 'node:test';
import { securitySummary } from '../lib/security-summary.ts';

test('reads the risk level, expiry date and notices', () => {
  assert.deepEqual(
    securitySummary({
      riskLevel: 'LOW',
      passwordExpiresAt: '2027-03-01T00:00:00Z',
      notices: [{ id: 'n1', title: 'New device', message: 'A new device signed in.' }],
    }),
    {
      riskLevel: 'LOW',
      passwordExpiresAt: '2027-03-01T00:00:00Z',
      notices: [{ id: 'n1', title: 'New device', message: 'A new device signed in.' }],
    }
  );
});

test('shows nothing for missing, blank or wrongly typed fields', () => {
  const empty = { riskLevel: undefined, passwordExpiresAt: undefined, notices: [] };
  for (const raw of [undefined, null, {}, { riskLevel: 3, passwordExpiresAt: 'soon', notices: 'none' }]) {
    assert.deepEqual(securitySummary(raw), empty);
  }
  assert.deepEqual(securitySummary({ notices: [null, {}, { message: 'Check your sessions.' }] }).notices, [
    { id: '2', title: undefined, message: 'Check your sessions.' },
  ]);
});

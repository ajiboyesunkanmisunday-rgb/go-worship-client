import test from 'node:test';
import assert from 'node:assert/strict';
import { domainState, serverTime } from '../lib/custom-domain.ts';

const now = new Date('2026-12-20T12:00:00Z');

test('a time without a zone is read as UTC', () => {
  assert.equal(serverTime('2026-12-20T11:03:00').toISOString(), '2026-12-20T11:03:00.000Z');
  assert.equal(serverTime('2026-12-20T11:03:00Z').toISOString(), '2026-12-20T11:03:00.000Z');
  assert.equal(serverTime('2026-12-20T12:03:00+01:00').toISOString(), '2026-12-20T11:03:00.000Z');
  assert.equal(serverTime('not a date'), null);
  assert.equal(serverTime(undefined), null);
});

test('a request past its time is shown as expired and cannot be checked', () => {
  const state = domainState('DNS_VERIFICATION_FAILED', '2026-12-20T11:03:00Z', now);
  assert.equal(state.label, 'Request expired');
  assert.equal(state.expired, true);
  assert.equal(state.awaitingRecords, false);
});

test('a request still in time waits for records', () => {
  for (const status of ['PENDING_DNS_CONFIGURATION', 'DNS_VERIFICATION_PENDING', 'DNS_VERIFICATION_FAILED']) {
    const state = domainState(status, '2026-12-21T11:03:00Z', now);
    assert.equal(state.awaitingRecords, true, status);
    assert.equal(state.expired, false, status);
  }
});

test('confirmed records do not expire while the site is set up', () => {
  const state = domainState('TLS_PROVISIONING_PENDING', '2026-12-20T11:03:00Z', now);
  assert.equal(state.settingUp, true);
  assert.equal(state.expired, false);
});

test('every status the API can send has plain wording', () => {
  const statuses = [
    'PENDING_DNS_CONFIGURATION', 'DNS_VERIFICATION_PENDING', 'DNS_VERIFICATION_FAILED', 'DNS_VERIFIED',
    'NGINX_CONFIGURATION_PENDING', 'NGINX_CONFIGURATION_FAILED', 'TLS_PROVISIONING_PENDING',
    'TLS_PROVISIONING_FAILED', 'HTTPS_HEALTH_CHECK_PENDING', 'HTTPS_HEALTH_CHECK_FAILED', 'READY',
    'DISABLED', 'EXPIRED', 'FAILED',
  ];
  for (const status of statuses) {
    const state = domainState(status, undefined, now);
    assert.ok(state.label && state.detail, status);
    assert.doesNotMatch(state.label, /_|[A-Z]{3,}/, status);
  }
  assert.equal(domainState(undefined), null);
});

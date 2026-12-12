import assert from 'node:assert/strict';
import { test } from 'node:test';
import { workspaceSlug } from '../lib/workspace-slug.ts';
import { provisionOutcome } from '../lib/provision-outcome.ts';

test('derives the workspace ID from the legal name', () => {
  assert.equal(workspaceSlug('  Église de la Grâce, Inc.  '), 'eglise-de-la-grace-inc');
  assert.equal(workspaceSlug(''), '');
  assert.equal(workspaceSlug('!!!'), 'workspace');
});

test('keeps the workspace ID to fifty characters without a trailing dash', () => {
  assert.equal(workspaceSlug(`${'a'.repeat(49)} church`), 'a'.repeat(49));
});

test('reports an invitation and first sign-in from the response', () => {
  assert.deepEqual(provisionOutcome({ data: { inviteSent: true, firstLoginRequired: true } }, 'pastor@grace.test'), [
    'An invitation was sent to pastor@grace.test.',
    'The administrator must complete first sign-in.',
  ]);
});

test('reports an existing administrator', () => {
  assert.deepEqual(provisionOutcome({ data: { inviteSent: false, firstLoginRequired: false } }, 'pastor@grace.test'), [
    'An existing administrator account was used for pastor@grace.test. No invitation was sent.',
    'The administrator does not need to complete first sign-in.',
  ]);
});

test('says nothing when the response does not say', () => {
  assert.deepEqual(provisionOutcome({ ok: true }, 'pastor@grace.test'), []);
  assert.deepEqual(provisionOutcome(undefined, 'pastor@grace.test'), []);
});

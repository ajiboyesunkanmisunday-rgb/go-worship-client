import assert from 'node:assert/strict';
import { test } from 'node:test';
import { domainSetupReference } from '../lib/domain-setup.ts';

test('reads the reference from the custom domain setup link', () => {
  assert.equal(domainSetupReference('/ministry/custom-domain?ref=abc123'), 'abc123');
});

test('ignores every other page', () => {
  assert.equal(domainSetupReference(null), null);
  assert.equal(domainSetupReference('/ministry/custom-domain'), null);
  assert.equal(domainSetupReference('/ministry/custom-domain?ref='), null);
  assert.equal(domainSetupReference('/ministry/members?ref=abc123'), null);
});

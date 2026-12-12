import assert from 'node:assert/strict';
import { test } from 'node:test';
import { publicContactDetails } from '../lib/api/public-contact.ts';

const brand = { supportEmail: 'support@platform.test' };

test('a church never shows the platform support address as its own', () => {
  assert.equal(publicContactDetails({ email: '' }, brand, 'TENANT').publicEmail, undefined);
  assert.equal(publicContactDetails({}, brand, 'UNKNOWN').publicEmail, undefined);
});

test('a website shows the contact details its account saved', () => {
  const account = { email: 'office@church.test', phone: '+1 555 0100', address: '1 Hill Road' };
  assert.deepEqual(publicContactDetails(account, brand, 'TENANT'), {
    publicEmail: 'office@church.test',
    publicPhone: '+1 555 0100',
    publicAddress: '1 Hill Road',
  });
});

test('the platform site falls back to its support address', () => {
  assert.equal(publicContactDetails({}, brand, 'SYSTEM_OWNER').publicEmail, 'support@platform.test');
});

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { churchName, welcomeLine } from '../lib/welcome-line.ts';

const church = { contextType: 'TENANT', displayName: 'Grace', branding: { organizationName: 'Grace Chapel' } };
const platform = { contextType: 'SYSTEM_OWNER', displayName: 'Go Worship', branding: {} };

test('a church address is welcomed by the church name', () => {
  assert.equal(welcomeLine(church), 'Welcome to Grace Chapel.');
  assert.equal(churchName({ ...church, branding: undefined }), 'Grace');
});

test('the platform address keeps the platform line', () => {
  assert.equal(welcomeLine(platform), 'Go-Worship church administration and giving platform.');
  assert.equal(welcomeLine(null), welcomeLine(platform));
  assert.equal(churchName(platform), undefined);
});

test('the sign-in and sign-up screens use the welcome line', () => {
  for (const file of ['components/auth/sign-in-form.tsx', 'app/auth/signup/page.tsx']) {
    assert.match(readFileSync(file, 'utf8'), /welcomeLine\(context\)/, file);
  }
});

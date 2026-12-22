import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const form = readFileSync(new URL('../components/auth/sign-in-form.tsx', import.meta.url), 'utf8');

test('the sign-in fields name themselves so a password manager can fill both', () => {
  assert.match(form, /autoComplete="username"/);
  assert.match(form, /autoComplete="current-password"/);
});

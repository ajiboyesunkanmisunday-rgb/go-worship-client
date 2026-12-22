import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

const source = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');

test('sign-in and password recovery never ask for the church web address', () => {
  for (const file of ['components/auth/sign-in-form.tsx', 'app/auth/forgot-password/page.tsx']) {
    assert.doesNotMatch(source(file), /name="church"/, file);
  }
});

test('no sign-in page offers Google sign-in', () => {
  const form = source('components/auth/sign-in-form.tsx');
  assert.doesNotMatch(form, /google/i);
  for (const portal of ['auth', 'system', 'ministry', 'ministry-admin', 'sermon-admin', 'group-leader']) {
    assert.match(source(`app/${portal}/login/page.tsx`), /<SignInForm/, portal);
  }
  assert.equal(existsSync(new URL('../app/bff/auth/google/route.ts', import.meta.url)), false);
});

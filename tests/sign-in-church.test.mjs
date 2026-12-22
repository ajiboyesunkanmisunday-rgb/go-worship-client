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

test('sign-in and password reset skip the security check only when the API says the church does not need it', () => {
  for (const file of ['app/bff/auth/login/route.ts', 'app/bff/auth/forgot-password/route.ts', 'app/bff/auth/register/route.ts']) {
    assert.match(source(file), /!captchaToken && \(await captchaSettingFor\(/, file);
  }
  assert.match(source('components/auth/sign-in-form.tsx'), /securityCheck\('login'\)/);
  assert.match(source('app/auth/forgot-password/page.tsx'), /securityCheck\('forgot_password'\)/);
});

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const source = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');

test('sign-in and password recovery never ask for the church web address', () => {
  for (const file of ['components/auth/sign-in-form.tsx', 'app/auth/forgot-password/page.tsx']) {
    assert.doesNotMatch(source(file), /name="church"/, file);
  }
});

test('one sign-in page serves administrators, staff and members, and the old staff addresses lead to it', () => {
  assert.match(source('app/auth/login/page.tsx'), /<SignInForm[^>]*portalKind="member"/);
  for (const portal of ['ministry', 'ministry-admin', 'sermon-admin', 'group-leader']) {
    assert.match(source(`app/${portal}/login/page.tsx`), /redirect\(pathWithQuery\('\/auth\/login'/, portal);
  }
  assert.doesNotMatch(source('components/auth/sign-in-form.tsx'), /Church administrator or staff\?/);
  assert.match(source('proxy.ts'), /portal\.prefix === '\/system' \? portal\.login : '\/auth\/login'/);
});

test('Google sign-in is offered to members only, on a church address, and the BFF drops staff sessions', () => {
  assert.match(source('components/auth/sign-in-form.tsx'), /googleOffered\(context, GOOGLE_CLIENT_ID\)/);
  assert.match(source('app/auth/signup/page.tsx'), /<GoogleMemberButton/);
  const route = source('app/bff/auth/google/route.ts');
  assert.match(route, /isStaffOnlyAccount\(roles\)/);
  assert.match(route, /'X-Tenant-Domain': church\.domain/);
  assert.match(route, /!captchaToken && \(await captchaSettingFor\(church\.domain\)\)\.required/);
  assert.match(source('lib/request-guard.ts'), /'\/bff\/auth\/google'/);
});

test('every sign-in and sign-up screen has a link to the home page', () => {
  assert.match(source('components/auth/auth-shell.tsx'), /href="\/"[\s\S]*aria-label="Go to the home page"/);
});

test('sign-in and password reset skip the security check only when the API says the church does not need it', () => {
  for (const file of ['app/bff/auth/login/route.ts', 'app/bff/auth/forgot-password/route.ts', 'app/bff/auth/register/route.ts']) {
    assert.match(source(file), /!captchaToken && \(await captchaSettingFor\(/, file);
  }
  assert.match(source('components/auth/sign-in-form.tsx'), /securityCheck\('login'\)/);
  assert.match(source('app/auth/forgot-password/page.tsx'), /securityCheck\('forgot_password'\)/);
});

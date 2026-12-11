import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const source = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');

test('sign-in and password recovery never ask for the church web address', () => {
  for (const file of ['components/auth/sign-in-form.tsx', 'app/auth/forgot-password/page.tsx']) {
    assert.doesNotMatch(source(file), /name="church"/, file);
  }
});

test('Google sign-in is offered only to members on a church address', () => {
  const form = source('components/auth/sign-in-form.tsx');
  assert.match(form, /const showGoogle =\s+!disableGoogle &&\s+!tenantId &&\s+context\?\.contextType === 'TENANT'/);
  assert.match(source('app/system/login/page.tsx'), /disableGoogle/);
  for (const portal of ['ministry', 'ministry-admin', 'sermon-admin', 'group-leader']) {
    assert.match(source(`app/${portal}/login/page.tsx`), /<MinistrySignInForm/, portal);
  }
  assert.match(form, /<SignInForm \{\.\.\.props\} disableGoogle \/>/);
});

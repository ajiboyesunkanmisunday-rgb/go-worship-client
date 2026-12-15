import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';

const read = (file) => readFileSync(file, 'utf8');

test('the church registration page sits inside the site navigation and footer', () => {
  assert.match(read('app/auth/register-church/page.tsx'), /<PublicPageShell>/);
});

test('the logo on the registration form leads home', () => {
  assert.match(read('components/auth/register-church-form.tsx'), /<Link href="\/" aria-label="Go Worship home">/);
});

test('the member sign-up pages send the platform address to church registration', () => {
  const layout = read('app/auth/signup/layout.tsx');
  assert.match(layout, /SYSTEM_OWNER/);
  assert.match(layout, /redirect\(createAccountHref\(context\)\)/);
});

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';

const form = readFileSync('app/contact/contact-form.tsx', 'utf8');

test('reCAPTCHA is mentioned only when a site key is configured', () => {
  assert.match(form, /captcha\.data\?\.siteKey\?\.trim\(\) && \(\s*<p[^>]*>\s*Protected by reCAPTCHA/);
});

test('the reCAPTCHA policies are links', () => {
  assert.match(form, /https:\/\/policies\.google\.com\/privacy/);
  assert.match(form, /https:\/\/policies\.google\.com\/terms/);
});

test('messages go only to the address that exists, and say so when the form is off', () => {
  assert.doesNotMatch(form, /public\/pages\/enquiries/);
  assert.match(form, /if \(!siteKey\) \{\s*setError\(/);
});

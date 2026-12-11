import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { test } from 'node:test';
import config from '../next.config.ts';

/** Every page in the app as its address, ignoring the folders that only group them. */
const pages = new Set(
  readdirSync(new URL('../app', import.meta.url), { recursive: true })
    .filter((file) => file.endsWith('page.tsx'))
    .map((file) => `/${file}`.replace(/\/page\.tsx$/, '').replace(/\/\([a-z-]+\)/g, '') || '/')
);

const redirects = await config.redirects();

const follow = (path) => {
  for (const { source, destination } of redirects) {
    const pattern = new RegExp(`^${source.replace(/:token/g, '([^/]+)')}$`);
    const match = pattern.exec(path);
    if (match) return destination.replace(/:token/g, match[1]);
  }
  return path;
};

test('a payment link and its older forms open the payment page', () => {
  assert.ok(pages.has('/c/[token]'));
  assert.equal(follow('/give/abc123'), '/c/abc123');
  assert.equal(follow('/checkout/links/abc123'), '/c/abc123');
});

test('the payment provider returns donors to the status page', () => {
  assert.equal(follow('/payment/status/abc123'), '/payments/status?token=abc123');
});

test('every address the API and its emails use leads to a page', () => {
  const used = ['/give', '/login', '/forgot-password', '/reset-password', '/activate', '/register/tenant',
    '/register/customer', '/guest/verify', '/docs'];

  for (const address of used) {
    assert.ok(pages.has(follow(address)), `${address} leads to ${follow(address)}, which is not a page`);
  }
});

test('the custom domain setup email opens the church custom domain page', () => {
  assert.ok(pages.has('/ministry/custom-domain'));
  assert.equal(follow('/tenant/custom-domain'), '/ministry/custom-domain');
});

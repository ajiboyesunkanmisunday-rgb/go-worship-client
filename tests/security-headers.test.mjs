import assert from 'node:assert/strict';
import { test } from 'node:test';
import config from '../next.config.ts';

test('every page is sent with the security headers', async () => {
  const [rule] = await config.headers();
  assert.equal(rule.source, '/:path*');
  const sent = Object.fromEntries(rule.headers.map(({ key, value }) => [key, value]));
  assert.match(sent['Strict-Transport-Security'], /max-age=\d{7,}/);
  assert.doesNotMatch(sent['Strict-Transport-Security'], /includeSubDomains/);
  assert.match(sent['Content-Security-Policy'], /frame-ancestors 'self'/);
  assert.equal(sent['X-Content-Type-Options'], 'nosniff');
  assert.equal(sent['Referrer-Policy'], 'strict-origin-when-cross-origin');
  assert.equal(config.poweredByHeader, false);
});

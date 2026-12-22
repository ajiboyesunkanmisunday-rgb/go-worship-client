import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import {
  deliverHeldRefresh,
  heldRefreshToken,
  holdRefreshToken,
  MAX_REPLY_HEADER_BYTES,
  LATER_HEADER_ALLOWANCE,
  refreshCookieBytes,
  replyHeaderBytes,
  wouldOverflow,
} from '../lib/deferred-refresh.ts';

const source = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
const token = (length, mark) => mark.repeat(length);
const WEB_SERVER_DEFAULT_LIMIT = 4096;

test('a reply with two large session cookies is held back, and fits the web server limit without the refresh cookie', () => {
  const access = token(1600, 'a');
  const refresh = token(1100, 'r');
  const headers = new Headers({ 'content-type': 'application/json', vary: 'Accept-Encoding' });
  headers.append('set-cookie', `gw_access=${access}; Max-Age=2592000; Path=/; HttpOnly; Secure; SameSite=strict`);
  const used = replyHeaderBytes(headers);
  assert.ok(used + refreshCookieBytes(refresh) + LATER_HEADER_ALLOWANCE > MAX_REPLY_HEADER_BYTES);
  assert.equal(wouldOverflow(used, refresh), true);
  assert.ok(used + LATER_HEADER_ALLOWANCE < WEB_SERVER_DEFAULT_LIMIT);
});

test('small tokens still travel in the sign-in reply', () => {
  const headers = new Headers({ 'content-type': 'application/json' });
  headers.append('set-cookie', `gw_access=${token(300, 'a')}; Path=/; HttpOnly`);
  assert.equal(wouldOverflow(replyHeaderBytes(headers), token(300, 'r')), false);
  assert.ok(MAX_REPLY_HEADER_BYTES < WEB_SERVER_DEFAULT_LIMIT);
});

test('a held refresh token goes only to a browser that holds the matching access cookie', () => {
  holdRefreshToken('access-one', 'refresh-one');
  assert.equal(heldRefreshToken('access-one', false), 'refresh-one');
  assert.equal(heldRefreshToken('access-one', false), 'refresh-one');
  assert.equal(heldRefreshToken('access-two', false), null);
  assert.equal(heldRefreshToken(undefined, false), null);
});

test('the hold ends once the browser sends the refresh cookie back', () => {
  holdRefreshToken('access-three', 'refresh-three');
  assert.equal(heldRefreshToken('access-three', true), null);
  assert.equal(heldRefreshToken('access-three', false), null);
});

test('a held refresh token expires', () => {
  const now = Date.now();
  holdRefreshToken('access-four', 'refresh-four', now);
  assert.equal(heldRefreshToken('access-four', false, now + 6 * 60 * 1000), null);
});

test('the delivered refresh cookie keeps the same protections as before', () => {
  holdRefreshToken('access-five', 'refresh-five');
  const written = [];
  deliverHeldRefresh(
    { cookies: { get: (name) => (name === 'gw_access' ? { value: 'access-five' } : undefined) } },
    { cookies: { set: (name, value, options) => written.push({ name, value, options }) } }
  );
  assert.equal(written.length, 1);
  assert.equal(written[0].name, 'gw_refresh');
  assert.equal(written[0].value, 'refresh-five');
  assert.equal(written[0].options.httpOnly, true);
  assert.equal(written[0].options.sameSite, 'strict');
  assert.equal(written[0].options.path, '/');
  assert.equal(written[0].options.maxAge, 60 * 60 * 24 * 30);
});

test('nothing is attached for a browser without a hold', () => {
  const written = [];
  deliverHeldRefresh(
    { cookies: { get: () => undefined } },
    { cookies: { set: (...args) => written.push(args) } }
  );
  assert.deepEqual(written, []);
});

test('session cookies are set through the size check and the request filter delivers the held one', () => {
  const server = source('lib/api/server.ts');
  assert.match(server, /wouldOverflow\(replyHeaderBytes\(res\.headers\), refreshToken\)/);
  assert.match(server, /holdRefreshToken\(accessToken, refreshToken\)/);
  assert.match(source('proxy.ts'), /deliverHeldRefresh\(req, res\)/);
});

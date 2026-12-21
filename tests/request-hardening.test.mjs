import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { forwardedHeaders, gatewayPath, replyPolicy } from '../lib/api/gateway-rules.ts';
import { crossSiteChange, rateLimiter } from '../lib/request-guard.ts';

test('the gateway reaches only endpoints under the API prefix', () => {
  assert.equal(gatewayPath(['tenant', 'members', '01M9GSMH4GWS7Y9D0BNKQVDGR8']), 'tenant/members/01M9GSMH4GWS7Y9D0BNKQVDGR8');
  assert.equal(gatewayPath(['public', 'pages', 'privacy-policy', 'file']), 'public/pages/privacy-policy/file');
  for (const segments of [
    ['..', 'actuator'],
    ['x/../auth', 'login'],
    ['1', '2/../../v3', 'api-docs'],
    ['%2e%2e', 'actuator'],
    ['%252e%252e', 'actuator'],
    ['x%2F..%2Fauth', 'login'],
    ['a\\..\\b'],
    ['members;x=1'],
    ['members?all=true'],
    ['.'],
    [''],
  ]) {
    assert.equal(gatewayPath(segments), null, JSON.stringify(segments));
  }
});

test('church sign-up cannot go around its own route', () => {
  assert.equal(gatewayPath(['public', 'tenants', 'register']), null);
  assert.equal(gatewayPath(['public', 'Tenants', 'Register']), null);
});

test('a browser cannot name a tenant, a host, an address or a token', () => {
  const headers = forwardedHeaders(new Headers({
    'content-type': 'application/json',
    'x-captcha-token': 'abc',
    'x-tenant-id': 'other-church',
    'x-tenant-domain': 'other.example',
    'x-forwarded-host': 'attacker.example',
    'x-forwarded-for': '1.1.1.1',
    'x-real-ip': '203.0.113.9',
    authorization: 'Bearer forged',
    cookie: 'gw_access=1',
  }));
  assert.deepEqual([...headers.keys()].sort(), ['content-type', 'x-captcha-token', 'x-forwarded-for', 'x-real-ip']);
  assert.equal(headers.get('x-forwarded-for'), '203.0.113.9');
});

test('files that could run script are sandboxed', () => {
  for (const type of ['text/html;charset=UTF-8', 'image/svg+xml', 'application/xml', '']) {
    assert.match(replyPolicy(type)['Content-Security-Policy'], /^sandbox/, type);
  }
  assert.deepEqual(replyPolicy('application/json;charset=UTF-8'), {});
  assert.deepEqual(replyPolicy('application/pdf'), {});
});

test('a change sent by another site is refused', () => {
  const host = 'church.go-worship.com';
  assert.equal(crossSiteChange('POST', `https://${host}`, host), false);
  assert.equal(crossSiteChange('POST', 'https://other.go-worship.com', host), true);
  assert.equal(crossSiteChange('DELETE', 'null', host), true);
  assert.equal(crossSiteChange('GET', 'https://other.example', host), false);
  assert.equal(crossSiteChange('POST', null, host), false);
});

test('a sign-in route stops one address after its limit and lets it back a minute later', () => {
  let time = 0;
  const wait = rateLimiter(() => time);
  for (let call = 0; call < 6; call += 1) assert.equal(wait('/bff/auth/forgot-password', 'a'), 0);
  assert.equal(wait('/bff/auth/forgot-password', 'a'), 60);
  assert.equal(wait('/bff/auth/forgot-password', 'b'), 0);
  assert.equal(wait('/bff/gw/tenant/members', 'a'), 0);
  assert.equal(wait('/bff/auth/forgot-password', null), 0);
  time = 60_000;
  assert.equal(wait('/bff/auth/forgot-password', 'a'), 0);
});

test('the upstream is never an address, a machine name or a redirect target', () => {
  const server = readFileSync('lib/api/server.ts', 'utf8');
  const pattern = new RegExp(server.match(/const PUBLIC_HOSTNAME = \/(.+)\/;/)[1]);
  for (const host of ['grace.go-worship.com', 'gracecity.online', 'church.example.xn--p1ai']) assert.ok(pattern.test(host), host);
  for (const host of ['169.254.169.254', '127.0.0.1', 'localhost', 'go-worship-api', '[::1]', 'a@b.com', 'a.com/x']) assert.ok(!pattern.test(host), host);
  assert.match(server, /redirect: 'manual'/);
});

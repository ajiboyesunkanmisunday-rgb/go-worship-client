import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { visitedDomain } from '../lib/api/church-domain.ts';
import { forwardedHeaders, gatewayPath, replyDisposition } from '../lib/api/gateway-rules.ts';
import { trustedHostCheck } from '../lib/api/trusted-host.ts';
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

test('a file that could run script is downloaded, never opened', () => {
  for (const type of ['text/html;charset=UTF-8', 'image/svg+xml', 'application/xml', 'text/csv']) {
    assert.equal(replyDisposition(type, null), 'attachment', type);
  }
  assert.equal(replyDisposition('text/html', 'inline; filename="page.html"'), 'attachment; filename="page.html"');
  assert.equal(replyDisposition('application/json;charset=UTF-8', null), null);
  assert.equal(replyDisposition('application/pdf', 'inline; filename="a.pdf"'), 'inline; filename="a.pdf"');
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

test('only a public host name can be a church address', () => {
  const ours = (name) => name === 'go-worship.com';
  assert.equal(visitedDomain('Grace.go-worship.com:443', ours), 'grace.go-worship.com');
  for (const host of ['169.254.169.254', '127.0.0.1', 'localhost', 'go-worship-api', '[::1]', 'a@b.com', 'a.com/x', 'go-worship.com']) {
    assert.equal(visitedDomain(host, ours), null, host);
  }
});

const ADDRESSES = {
  'custom-domains.go-worship.com': ['203.0.113.10'],
  'grace.example': ['203.0.113.10', '2001:db8:0:0:0:0:0:1'],
  'parked.example': ['198.51.100.5'],
  'half.example': ['203.0.113.10', '198.51.100.5'],
  'nobody.example': ['203.0.113.10'],
};

test('a host is fetched from only when it is ours and a church is there', async () => {
  let time = 0;
  const asked = [];
  const trusted = trustedHostCheck({
    addressesOf: async (name) => {
      if (!ADDRESSES[name]) throw new Error('ENOTFOUND');
      return ADDRESSES[name];
    },
    findChurch: async (name) => {
      asked.push(name);
      return name === 'grace.example' ? 'church' : null;
    },
    extraAddresses: ['2001:db8::1', ''],
    now: () => time,
  });
  assert.equal(await trusted('qa.go-worship.com'), true);
  assert.equal(await trusted('grace.example'), true);
  for (const name of ['parked.example', 'half.example', 'missing.example', 'nobody.example']) {
    assert.equal(await trusted(name), false, name);
  }
  assert.deepEqual(asked, ['grace.example', 'nobody.example']);
  await trusted('grace.example');
  assert.equal(asked.length, 2);
  time = 60_000;
  await trusted('grace.example');
  assert.equal(asked.length, 3);
});

test('a host that cannot be checked is refused and checked again later', async (t) => {
  t.mock.method(console, 'error', () => {});
  let down = true;
  const trusted = trustedHostCheck({
    addressesOf: async (name) => ADDRESSES[name],
    findChurch: async () => {
      if (down) throw new Error('unreachable');
      return 'church';
    },
  });
  assert.equal(await trusted('nobody.example'), false);
  down = false;
  assert.equal(await trusted('nobody.example'), true);
});

test('the server does not follow a redirect from the API', () => {
  assert.match(readFileSync('lib/api/server.ts', 'utf8'), /redirect: 'manual'/);
});

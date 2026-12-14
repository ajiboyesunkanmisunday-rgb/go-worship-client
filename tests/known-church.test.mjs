import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { emailDomain, knownChurch, withKnownChurch } from '../lib/known-church.ts';

const FIRST = '01M9GGHHP7ME2DFD2N6STKZF1Q';
const SECOND = '01M8GXB3ASY5J2B30SSW7542D6';

test('an account is matched to the church it last signed in to, without storing the address', () => {
  const cookie = withKnownChurch(undefined, ['Pastor@Example.org'], FIRST);
  assert.equal(knownChurch(cookie, ' pastor@example.org '), FIRST);
  assert.equal(knownChurch(cookie, 'someone@example.org'), null);
  assert.equal(cookie.includes('pastor'), false);
  assert.equal(knownChurch(withKnownChurch(cookie, ['pastor@example.org'], SECOND), 'pastor@example.org'), SECOND);
});

test('two administrators can share a browser, and the list stays short', () => {
  let cookie = withKnownChurch(undefined, ['one@example.org'], FIRST);
  cookie = withKnownChurch(cookie, ['two@example.org'], SECOND);
  assert.equal(knownChurch(cookie, 'one@example.org'), FIRST);
  assert.equal(knownChurch(cookie, 'two@example.org'), SECOND);
  for (let i = 0; i < 10; i += 1) cookie = withKnownChurch(cookie, [`n${i}@example.org`], FIRST);
  assert.equal(cookie.split('|').length, 5);
});

test('a tampered cookie names no church', () => {
  assert.equal(knownChurch('nonsense|x.y', 'one@example.org'), null);
  assert.equal(knownChurch(undefined, 'one@example.org'), null);
});

test('only an email address gives a domain', () => {
  assert.equal(emailDomain('Admin@GraceChurch.org'), 'gracechurch.org');
  for (const account of ['admin', 'admin@', '@x.org', 'a@b@c']) assert.equal(emailDomain(account), null, account);
});

test('the sign-in routes remember and use the church', () => {
  const read = (route) => readFileSync(`app/bff/auth/${route}/route.ts`, 'utf8');
  for (const route of ['login', 'forgot-password']) assert.match(read(route), /churchForAccount\(req, /, route);
  for (const route of ['login', 'mfa/verify', 'first-login/complete']) assert.match(read(route), /rememberChurchAdmin\(req, res, data\?\.claims\)/, route);
  assert.match(read('register-tenant'), /rememberChurch\(req, res, \[adminEmail\], tenantId\)/);
});

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { checkCaptcha } from '../lib/captcha-check.ts';

console.warn = () => {};
console.error = () => {};

const answering = (body, ok = true) => async () => ({ ok, status: ok ? 200 : 500, json: async () => body });
const check = (body, settings = {}) =>
  checkCaptcha('token', 'register', { secret: 'secret', production: true, send: answering(body), ...settings });

test('a person with a good score for this form passes', async () => {
  assert.equal(await check({ success: true, action: 'register', score: 0.9 }), 'passed');
  assert.equal(await check({ success: true, action: 'register', score: 0.5 }), 'passed');
});

test('low scores, other forms and used or forged tokens are refused', async () => {
  assert.equal(await check({ success: true, action: 'register', score: 0.3 }), 'refused');
  assert.equal(await check({ success: true, action: 'login', score: 0.9 }), 'refused');
  assert.equal(await check({ success: false, 'error-codes': ['timeout-or-duplicate'] }), 'refused');
  assert.equal(await check({ success: true, action: 'register' }), 'refused');
  assert.equal(await check({ success: true, action: 'register', score: 0.6 }, { threshold: '0.7' }), 'refused');
});

test('nothing gets through when the check cannot be made', async () => {
  const good = { success: true, action: 'register', score: 0.9 };
  assert.equal(await check(good, { secret: undefined }), 'unavailable');
  assert.equal(await check(good, { send: answering(good, false) }), 'unavailable');
  assert.equal(await check(good, { send: async () => { throw new Error('offline'); } }), 'unavailable');
});

test('development without a secret does not block sign-up', async () => {
  assert.equal(await checkCaptcha('token', 'register', { secret: undefined, production: false }), 'passed');
});

test('church sign-up is checked before it reaches the API', () => {
  const route = readFileSync('app/bff/auth/register-tenant/route.ts', 'utf8');
  assert.ok(route.indexOf('await checkCaptcha(') > 0);
  assert.ok(route.indexOf('await checkCaptcha(') < route.indexOf("'/public/tenants/register',"));
});

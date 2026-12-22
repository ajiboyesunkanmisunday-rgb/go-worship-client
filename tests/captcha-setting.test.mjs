import assert from 'node:assert/strict';
import { test } from 'node:test';
import { captchaSettingFailure, readCaptchaSetting, readServedCaptchaSetting } from '../lib/captcha-setting.ts';

test('a church that switched the check off is not asked for one', () => {
  assert.deepEqual(readCaptchaSetting(200, { captchaRequired: false }), { required: false });
});

test('the platform address keeps the check and its site key', () => {
  assert.deepEqual(readCaptchaSetting(200, { ok: true, siteKey: ' abc ', captchaRequired: true }), {
    required: true,
    siteKey: 'abc',
  });
});

test('any unclear answer keeps the check on', () => {
  assert.deepEqual(readCaptchaSetting(200, {}), { required: true });
  assert.deepEqual(readCaptchaSetting(200, null), { required: true });
  assert.deepEqual(readCaptchaSetting(200, { captchaRequired: 'false' }), { required: true });
  assert.deepEqual(readCaptchaSetting(404, { captchaRequired: false }), { required: true });
  assert.deepEqual(readCaptchaSetting(500, { siteKey: 'abc' }), { required: true });
  assert.deepEqual(captchaSettingFailure(), { required: true });
});

test('the page reads the reply of its own server route, which uses the required field', () => {
  assert.deepEqual(readServedCaptchaSetting(200, { required: false }), { required: false });
  assert.deepEqual(readServedCaptchaSetting(200, { required: true, siteKey: 'abc' }), { required: true });
  assert.deepEqual(readServedCaptchaSetting(200, { captchaRequired: false }), { required: true });
  assert.deepEqual(readServedCaptchaSetting(503, { required: false }), { required: true });
  assert.deepEqual(readServedCaptchaSetting(200, null), { required: true });
});

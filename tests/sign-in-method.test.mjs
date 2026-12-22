import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { beforeEach, test } from 'node:test';
import { noteSignIn, openingMethod, rememberDefaultMethod, rememberedDefaultMethod, sentCodeId } from '../lib/sign-in-method.ts';

const stored = new Map();
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: {
    getItem: (key) => stored.get(key) ?? null,
    setItem: (key, value) => stored.set(key, String(value)),
    removeItem: (key) => stored.delete(key),
  },
});
beforeEach(() => stored.clear());

const all = ['OTP_SMS', 'OTP_EMAIL', 'TOTP'];

test('the code screen opens on the authenticator app when no default is chosen', () => {
  assert.equal(openingMethod(all), 'TOTP');
  assert.equal(openingMethod(all, 'NONE'), 'TOTP');
});

test('the code screen opens on the chosen default', () => {
  assert.equal(openingMethod(all, 'OTP_EMAIL'), 'OTP_EMAIL');
  assert.equal(openingMethod(all, 'OTP_SMS'), 'OTP_SMS');
});

test('a default that is no longer set up is passed over', () => {
  assert.equal(openingMethod(['TOTP', 'OTP_EMAIL'], 'OTP_SMS'), 'TOTP');
  assert.equal(openingMethod(['OTP_EMAIL']), 'OTP_EMAIL');
});

test('each account on a shared browser keeps its own default', () => {
  assert.equal(noteSignIn('first@church.test'), null);
  rememberDefaultMethod('OTP_SMS');
  assert.equal(noteSignIn('second@church.test'), null);
  rememberDefaultMethod('OTP_EMAIL');
  assert.equal(noteSignIn(' First@Church.test '), 'OTP_SMS');
  rememberDefaultMethod('NONE');
  assert.equal(noteSignIn('first@church.test'), null);
});

test('email addresses are not written to the browser', () => {
  noteSignIn('first@church.test');
  rememberDefaultMethod('TOTP');
  assert.doesNotMatch(JSON.stringify([...stored]), /church\.test/);
});

test('a default is not credited to the previous account when the address is unknown', () => {
  noteSignIn('first@church.test');
  noteSignIn();
  rememberDefaultMethod('OTP_EMAIL');
  assert.equal(noteSignIn('first@church.test'), null);
});

test('the id of a sent code is read from the JSON text the server returns', () => {
  assert.equal(sentCodeId({ payloadJson: '{"tokenId":"abc123"}' }), 'abc123');
  assert.equal(sentCodeId({ tokenId: 'abc123' }), 'abc123');
  assert.equal(sentCodeId({ payloadJson: 'not json' }), '');
  assert.equal(sentCodeId({}), '');
});

test('the verification dialog for a sensitive action opens on the person\'s own default method', () => {
  const dialog = readFileSync(new URL('../components/shared/step-up-mfa-dialog.tsx', import.meta.url), 'utf8');
  assert.match(dialog, /useState\(\(\) => openingMethod\(methods, rememberedDefaultMethod\(\)\)\)/);
  assert.doesNotMatch(dialog, /useState\(methods\[0\]/);
});

test('the remembered default is returned for whoever signed in, and null when none is known', () => {
  assert.equal(rememberedDefaultMethod(), null);
  noteSignIn('person@example.test');
  assert.equal(rememberedDefaultMethod(), null);
  rememberDefaultMethod('TOTP');
  assert.equal(rememberedDefaultMethod(), 'TOTP');
});

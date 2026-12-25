import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  CENTRAL_SIGN_IN_ORIGIN,
  GOOGLE_CREDENTIAL_MESSAGE,
  credentialFromMessage,
  credentialNonce,
  isSignInState,
  newSignInState,
  parseChurchOrigin,
  signInWindowAddress,
} from '../lib/google-central.ts';

const base64url = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');
const credential = (nonce) => `${base64url({ alg: 'RS256' })}.${base64url({ nonce, email: 'member@example.org' })}.signature`;

const popup = {};
const state = newSignInState();
const message = (overrides = {}) => ({
  origin: CENTRAL_SIGN_IN_ORIGIN,
  source: popup,
  data: { type: GOOGLE_CREDENTIAL_MESSAGE, state, idToken: credential(state) },
  ...overrides,
});

test('a sign-in request value is 32 hex characters and differs each time', () => {
  assert.equal(isSignInState(state), true);
  assert.notEqual(newSignInState(), state);
  assert.equal(isSignInState('abc'), false);
  assert.equal(isSignInState(undefined), false);
});

test('only a plain https church address is accepted as the page that opened the window', () => {
  assert.equal(parseChurchOrigin('https://jhdc.online'), 'https://jhdc.online');
  assert.equal(parseChurchOrigin('https://grace.go-worship.com'), 'https://grace.go-worship.com');
  assert.equal(parseChurchOrigin('http://jhdc.online'), null);
  assert.equal(parseChurchOrigin('https://jhdc.online:8443'), null);
  assert.equal(parseChurchOrigin('https://jhdc.online/path'), null);
  assert.equal(parseChurchOrigin('https://user@jhdc.online'), null);
  assert.equal(parseChurchOrigin('javascript:alert(1)'), null);
  assert.equal(parseChurchOrigin(''), null);
  assert.equal(parseChurchOrigin(undefined), null);
});

test('the sign-in window opens on the platform address and names the church page and request', () => {
  const url = new URL(signInWindowAddress('https://jhdc.online', state));
  assert.equal(url.origin, CENTRAL_SIGN_IN_ORIGIN);
  assert.equal(url.pathname, '/google-popup');
  assert.equal(url.searchParams.get('origin'), 'https://jhdc.online');
  assert.equal(url.searchParams.get('state'), state);
});

test('the request value is read back from the credential', () => {
  assert.equal(credentialNonce(credential('abc')), 'abc');
  assert.equal(credentialNonce('not-a-credential'), null);
  assert.equal(credentialNonce('a.%%%.c'), null);
});

test('a credential from the opened window for this request is accepted', () => {
  assert.equal(credentialFromMessage(message(), { source: popup, state }), message().data.idToken);
});

test('a message from another address, another window or another request is ignored', () => {
  const expected = { source: popup, state };
  assert.equal(credentialFromMessage(message({ origin: 'https://evil.example' }), expected), null);
  assert.equal(credentialFromMessage(message({ origin: 'https://jhdc.online' }), expected), null);
  assert.equal(credentialFromMessage(message({ source: {} }), expected), null);
  assert.equal(credentialFromMessage(message({ data: { ...message().data, state: newSignInState() } }), expected), null);
  assert.equal(credentialFromMessage(message({ data: { ...message().data, type: 'other' } }), expected), null);
  assert.equal(credentialFromMessage(message({ data: null }), expected), null);
});

test('a credential Google issued for a different request is refused', () => {
  const stolen = { ...message().data, idToken: credential(newSignInState()) };
  assert.equal(credentialFromMessage(message({ data: stolen }), { source: popup, state }), null);
  const unsigned = { ...message().data, idToken: 'nothing' };
  assert.equal(credentialFromMessage(message({ data: unsigned }), { source: popup, state }), null);
});

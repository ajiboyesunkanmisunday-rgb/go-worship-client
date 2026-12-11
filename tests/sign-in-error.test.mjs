import assert from 'node:assert/strict';
import { test } from 'node:test';
import { signInError } from '../lib/sign-in-error.ts';

test('a refused sign-in on the platform address says where church accounts sign in', () => {
  assert.match(signInError('Invalid credentials', 401, true), /church’s own web address/);
});

test('other failures keep the message from the server', () => {
  assert.equal(signInError('Invalid credentials', 401, false), 'Invalid credentials');
  assert.equal(signInError('Too many attempts', 403, true), 'Too many attempts');
});

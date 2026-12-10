import assert from 'node:assert/strict';
import { test } from 'node:test';
import { churchDomain } from '../lib/api/church-domain.ts';

const domain = (typed) => churchDomain(typed, 'go-worship.com');

test('completes a short church name', () => {
  assert.equal(domain(' GraceCommunity '), 'gracecommunity.go-worship.com');
});

test('accepts a full address or a pasted link', () => {
  assert.equal(domain('give.example.org'), 'give.example.org');
  assert.equal(domain('https://grace-community.go-worship.com/auth/login?x=1'), 'grace-community.go-worship.com');
});

test('rejects text that is not a web address', () => {
  assert.equal(domain('grace community church'), null);
  assert.equal(domain('-grace'), null);
  assert.equal(domain(''), null);
});

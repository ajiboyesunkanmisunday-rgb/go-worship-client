import assert from 'node:assert/strict';
import { test } from 'node:test';
import { churchDomain, visitedDomain } from '../lib/api/church-domain.ts';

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

const platform = (name) => name === 'go-worship.com';

test('treats a church address or custom domain as the church visited', () => {
  assert.equal(visitedDomain('qa-test-church.go-worship.com', platform), 'qa-test-church.go-worship.com');
  assert.equal(visitedDomain('Give.Example.org:443', platform), 'give.example.org');
});

test('names no church on the platform address or a local one', () => {
  assert.equal(visitedDomain('go-worship.com', platform), null);
  assert.equal(visitedDomain('localhost:3000', platform), null);
  assert.equal(visitedDomain('127.0.0.1', platform), null);
  assert.equal(visitedDomain('', platform), null);
});

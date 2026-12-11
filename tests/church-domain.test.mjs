import assert from 'node:assert/strict';
import { test } from 'node:test';
import { visitedDomain } from '../lib/api/church-domain.ts';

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

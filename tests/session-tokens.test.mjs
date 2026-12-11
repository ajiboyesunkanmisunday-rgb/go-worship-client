import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { withoutSessionTokens } from '../lib/api/session-tokens.ts';

test('session tokens are removed from a verification reply', () => {
  const reply = JSON.stringify({ ok: true, accessToken: 'a.b.c', refreshToken: 'r' });

  assert.deepEqual(JSON.parse(withoutSessionTokens(reply)), { ok: true });
});

test('replies without a JSON object are passed through', () => {
  for (const body of ['', 'Bad Gateway', '[1,2]', 'null']) {
    assert.equal(withoutSessionTokens(body), body);
  }
});

test('the gateway filters sign-in replies', () => {
  const gateway = readFileSync(new URL('../app/bff/gw/[...path]/route.ts', import.meta.url), 'utf8');

  assert.match(gateway, /pathStr\.startsWith\('auth\/'\)[\s\S]{0,120}withoutSessionTokens/);
});

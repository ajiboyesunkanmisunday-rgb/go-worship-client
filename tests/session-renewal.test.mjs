import assert from 'node:assert/strict';
import { test } from 'node:test';
import { renewSession } from '../lib/api/session-renewal.ts';

const issued = () =>
  new Response(JSON.stringify({ accessToken: 'access-2', refreshToken: 'refresh-2' }), { status: 200 });

test('requests that expire together share one exchange', async () => {
  let calls = 0;
  const exchange = async () => {
    calls += 1;
    return issued();
  };

  const results = await Promise.all([1, 2, 3].map(() => renewSession('refresh-shared', exchange)));
  const late = await renewSession('refresh-shared', exchange);

  assert.equal(calls, 1);
  for (const pair of [...results, late]) {
    assert.deepEqual(pair, { accessToken: 'access-2', refreshToken: 'refresh-2' });
  }
});

test('a refused exchange resolves to null and is tried again next time', async () => {
  let calls = 0;
  const refuse = async () => {
    calls += 1;
    return new Response('{}', { status: 401 });
  };

  assert.equal(await renewSession('refresh-refused', refuse), null);
  assert.equal(await renewSession('refresh-refused', refuse), null);
  assert.equal(calls, 2);
});

test('an unreachable API resolves to null', async () => {
  const unreachable = async () => {
    throw new Error('connect ECONNREFUSED');
  };

  assert.equal(await renewSession('refresh-unreachable', unreachable), null);
});

test('the old refresh token is kept when the API does not send a new one', async () => {
  const exchange = async () => new Response(JSON.stringify({ accessToken: 'access-3' }), { status: 200 });

  assert.deepEqual(await renewSession('refresh-kept', exchange), {
    accessToken: 'access-3',
    refreshToken: 'refresh-kept',
  });
});

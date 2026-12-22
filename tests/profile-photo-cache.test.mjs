import assert from 'node:assert/strict';
import { test } from 'node:test';
import { recallPhoto, rememberPhoto } from '../lib/profile-photo-cache.ts';

const memory = () => {
  const items = new Map();
  return { getItem: (k) => items.get(k) ?? null, setItem: (k, v) => items.set(k, v) };
};
const IMAGE = 'data:image/jpeg;base64,AAAA';

test('a kept photo comes back while the stored photo is the one it was made from', () => {
  const store = memory();
  rememberPhoto('u1', 'tenant/avatars/u1/a.jpg', IMAGE, store);
  assert.equal(recallPhoto('u1', 'tenant/avatars/u1/a.jpg', store), IMAGE);
});

test('a kept photo is not shown once the stored photo has changed', () => {
  const store = memory();
  rememberPhoto('u1', 'tenant/avatars/u1/a.jpg', IMAGE, store);
  assert.equal(recallPhoto('u1', 'tenant/avatars/u1/b.jpg', store), undefined);
});

test('one person never gets another person\'s kept photo', () => {
  const store = memory();
  rememberPhoto('u1', 'p', IMAGE, store);
  assert.equal(recallPhoto('u2', 'p', store), undefined);
});

test('nothing is kept or recalled without a user, a stored photo or an image', () => {
  const store = memory();
  rememberPhoto('', 'p', IMAGE, store);
  rememberPhoto('u1', '', IMAGE, store);
  rememberPhoto('u1', 'p', 'javascript:alert(1)', store);
  assert.equal(recallPhoto('u1', 'p', store), undefined);
  assert.equal(recallPhoto(undefined, 'p', store), undefined);
  assert.equal(recallPhoto('u1', undefined, store), undefined);
});

test('damaged or blocked storage is treated as no kept photo', () => {
  const broken = { getItem: () => '{not json', setItem: () => { throw new Error('full'); } };
  assert.equal(recallPhoto('u1', 'p', broken), undefined);
  assert.doesNotThrow(() => rememberPhoto('u1', 'p', IMAGE, broken));
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { clearAllFormDrafts, readFormDraft, removeFormDraft, writeFormDraft } from '../lib/form-draft.ts';

function memoryStore() {
  const data = new Map();
  return {
    get length() {
      return data.size;
    },
    key: (i) => [...data.keys()][i] ?? null,
    getItem: (k) => (data.has(k) ? data.get(k) : null),
    setItem: (k, v) => void data.set(k, String(v)),
    removeItem: (k) => void data.delete(k),
  };
}

test('a saved draft is read back with the time it was saved', () => {
  const store = memoryStore();
  writeFormDraft(store, 'event:new', { title: 'Youth night' }, 1_700_000_000_000);
  assert.deepEqual(readFormDraft(store, 'event:new'), { savedAt: 1_700_000_000_000, value: { title: 'Youth night' } });
});

test('there is no draft for a form that has none', () => {
  assert.equal(readFormDraft(memoryStore(), 'event:new'), null);
});

test('a removed draft is gone', () => {
  const store = memoryStore();
  writeFormDraft(store, 'sermon:new', { title: 'A' });
  removeFormDraft(store, 'sermon:new');
  assert.equal(readFormDraft(store, 'sermon:new'), null);
});

test('damaged or unexpected stored text is ignored', () => {
  const store = memoryStore();
  store.setItem('form-draft:a', '{not json');
  store.setItem('form-draft:b', '"text"');
  store.setItem('form-draft:c', JSON.stringify({ value: 1 }));
  for (const key of ['a', 'b', 'c']) assert.equal(readFormDraft(store, key), null, key);
});

test('a store that refuses to save does not stop the form', () => {
  const refusing = {
    getItem: () => {
      throw new Error('blocked');
    },
    setItem: () => {
      throw new Error('quota');
    },
    removeItem: () => {
      throw new Error('blocked');
    },
  };
  assert.doesNotThrow(() => writeFormDraft(refusing, 'k', { a: 1 }));
  assert.doesNotThrow(() => removeFormDraft(refusing, 'k'));
  assert.equal(readFormDraft(refusing, 'k'), null);
});

test('signing out removes every draft and nothing else', () => {
  const store = memoryStore();
  writeFormDraft(store, 'event:new', { a: 1 });
  writeFormDraft(store, 'sermon:7', { b: 2 });
  store.setItem('theme', 'light');
  clearAllFormDrafts(store);
  assert.equal(readFormDraft(store, 'event:new'), null);
  assert.equal(readFormDraft(store, 'sermon:7'), null);
  assert.equal(store.getItem('theme'), 'light');
});

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { applyOrder, loadOrder, moveItem, saveOrder } from '../lib/view-order.ts';

const id = (item) => item.id;
const items = ['a', 'b', 'c', 'd'].map((key) => ({ id: key }));
const memory = () => {
  const kept = new Map();
  return { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v), removeItem: (k) => kept.delete(k) };
};

test('items follow the saved order and new items go last in their own order', () => {
  assert.deepEqual(applyOrder(items, ['c', 'a'], id).map(id), ['c', 'a', 'b', 'd']);
  assert.deepEqual(applyOrder(items, ['d', 'x', 'b'], id).map(id), ['d', 'b', 'a', 'c']);
  assert.deepEqual(applyOrder(items, [], id).map(id), ['a', 'b', 'c', 'd']);
});

test('moving an item puts it where the target was, in either direction', () => {
  assert.deepEqual(moveItem(['a', 'b', 'c', 'd'], 'a', 'c'), ['b', 'c', 'a', 'd']);
  assert.deepEqual(moveItem(['a', 'b', 'c', 'd'], 'd', 'b'), ['a', 'd', 'b', 'c']);
});

test('moving to itself or to a missing item changes nothing', () => {
  const ids = ['a', 'b', 'c'];
  assert.equal(moveItem(ids, 'b', 'b'), ids);
  assert.equal(moveItem(ids, 'b', 'z'), ids);
  assert.equal(moveItem(ids, 'z', 'a'), ids);
});

test('a saved order is read back, and an empty order clears it', () => {
  const store = memory();
  saveOrder('roles', ['b', 'a'], store);
  assert.deepEqual(loadOrder('roles', store), ['b', 'a']);
  saveOrder('roles', [], store);
  assert.deepEqual(loadOrder('roles', store), []);
});

test('damaged or blocked storage reads as no saved order', () => {
  assert.deepEqual(loadOrder('roles', { getItem: () => '{oops', setItem() {}, removeItem() {} }), []);
  assert.deepEqual(loadOrder('roles', { getItem: () => '{"a":1}', setItem() {}, removeItem() {} }), []);
  assert.doesNotThrow(() => saveOrder('roles', ['a'], { getItem: () => null, setItem() { throw new Error('full'); }, removeItem() {} }));
});

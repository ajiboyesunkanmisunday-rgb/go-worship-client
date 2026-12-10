import { test } from 'node:test';
import assert from 'node:assert/strict';
import { markReceivedRead } from '../lib/api/read-receipts.ts';

const thread = [
  { receiptId: 'received-new', read: false },
  { receiptId: 'received-seen', read: true },
  { read: true },
  { receiptId: 'received-newer', read: false },
];

test('marks only received messages that are unread', async () => {
  const marked = [];
  assert.equal(await markReceivedRead(thread, async (id) => marked.push(id)), true);
  assert.deepEqual(marked, ['received-new', 'received-newer']);
});

test('changes nothing when everything is read', async () => {
  const marked = [];
  assert.equal(await markReceivedRead([thread[1], thread[2]], async (id) => marked.push(id)), false);
  assert.deepEqual(marked, []);
});

test('one failure does not stop the others', async (t) => {
  const logged = t.mock.method(console, 'error', () => {});
  const markRead = async (id) => {
    if (id === 'received-new') throw new Error('offline');
  };

  assert.equal(await markReceivedRead(thread, markRead), true);
  assert.equal(logged.mock.callCount(), 1);
});

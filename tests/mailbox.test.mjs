import assert from 'node:assert/strict';
import { test } from 'node:test';
import { inMailbox } from '../lib/mailbox.ts';

const conversations = [
  { id: 'received', received: true, sent: false, contacts: [{ category: 'MEMBER' }] },
  { id: 'sent', received: false, sent: true, contacts: [{ category: 'STAFF' }] },
  { id: 'both', received: true, sent: true, contacts: [{ category: 'STAFF' }] },
  { id: 'unmarked' },
];
const ids = (list) => list.map((c) => c.id);

test('splits conversations into received and sent', () => {
  assert.deepEqual(ids(inMailbox(conversations, 'inbox')), ['received', 'both', 'unmarked']);
  assert.deepEqual(ids(inMailbox(conversations, 'sent')), ['sent', 'both']);
});

test('narrows a mailbox to one audience', () => {
  assert.deepEqual(ids(inMailbox(conversations, 'inbox', 'STAFF')), ['both']);
});

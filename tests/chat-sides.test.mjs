import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const sources = ['app', 'components'].flatMap((root) =>
  readdirSync(root, { recursive: true })
    .filter((name) => name.endsWith('.tsx'))
    .map((name) => join(root, name))
);

test('every conversation separates sent messages from received ones', () => {
  const threads = sources.filter((file) => /\bgetInAppConversation\(/.test(readFileSync(file, 'utf8')));
  assert.ok(threads.length > 0);

  const oneSided = threads.filter((file) => !readFileSync(file, 'utf8').includes('<ChatMessage'));
  assert.deepEqual(oneSided, []);
});

test('opening a conversation marks its messages as read', () => {
  const unmarked = sources.filter((file) => {
    const source = readFileSync(file, 'utf8');
    return /\bgetInAppConversation\(/.test(source) && !source.includes('markReceivedRead(');
  });
  assert.deepEqual(unmarked, []);
});

test('every chat page can go from a conversation back to the list on a phone', () => {
  const stuck = sources.filter((file) => {
    const source = readFileSync(file, 'utf8');
    // The floating chat window has its own way back.
    if (file.endsWith('floating-chat-dock.tsx')) return false;
    return /\bgetInAppConversation\(/.test(source) && !source.includes('<ChatBackButton');
  });
  assert.deepEqual(stuck, []);
});

test('every portal shows message conversations on its Messages page', () => {
  const pages = ['app/system/(portal)/messages', 'app/ministry/(portal)/messages', 'app/dashboard/messages'];
  const without = pages.filter((dir) => !readFileSync(join(dir, 'page.tsx'), 'utf8').includes('<MessagesScreen'));
  assert.deepEqual(without, []);
});

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';

test('every list of received messages offers the message\'s link', () => {
  for (const file of [
    'components/shared/notifications-bell.tsx',
    'components/shared/announcements-button.tsx',
    'components/shared/direct-messages.tsx',
    'app/dashboard/notifications/page.tsx',
  ]) {
    assert.match(readFileSync(file, 'utf8'), /<NotificationLink url=/, file);
  }
});

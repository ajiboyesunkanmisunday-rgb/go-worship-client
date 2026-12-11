import assert from 'node:assert/strict';
import { test } from 'node:test';
import { notificationLink } from '../lib/notification-link.ts';

test('opens pages on this site and secure web addresses', () => {
  assert.equal(notificationLink('/dashboard/events'), '/dashboard/events');
  assert.equal(notificationLink('https://go-worship.com/support'), 'https://go-worship.com/support');
});

test('refuses script, insecure and look-alike addresses', () => {
  for (const url of [undefined, '', 'javascript:alert(1)', 'http://go-worship.com', '//elsewhere.test', '/\\elsewhere.test']) {
    assert.equal(notificationLink(url), null);
  }
});

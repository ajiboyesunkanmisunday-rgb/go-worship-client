import assert from 'node:assert/strict';
import { test } from 'node:test';
import { currentHref } from '../lib/current-page.ts';

const menu = ['/ministry/communication', '/ministry/communications-sent', '/ministry/media', '/ministry/media/uploads'];

test('a page whose address begins like another entry selects only its own', () => {
  assert.equal(currentHref('/ministry/communications-sent', menu), '/ministry/communications-sent');
});

test('a page under an entry selects that entry', () => {
  assert.equal(currentHref('/ministry/communication/new', menu), '/ministry/communication');
});

test('the closest entry wins when one sits under another', () => {
  assert.equal(currentHref('/ministry/media/uploads', menu), '/ministry/media/uploads');
});

test('a page outside the menu selects nothing', () => {
  assert.equal(currentHref('/ministry/my-account', menu), undefined);
});

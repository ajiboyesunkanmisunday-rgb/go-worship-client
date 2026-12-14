import { test } from 'node:test';
import assert from 'node:assert/strict';

const { platformAudience, churchMessageType } = await import('../lib/message-audience.ts');
const { messageExtras } = await import('../lib/notification-link.ts');

const form = (fields) => {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.append(key, value);
  return data;
};

test('a platform message goes to every tenant, to one, or to several', () => {
  assert.deepEqual(platformAudience('all', []), { audienceMode: 'ALL', tenantIds: undefined });
  assert.deepEqual(platformAudience('one', ['t1']), { audienceMode: 'INDIVIDUAL', tenantIds: ['t1'] });
  assert.deepEqual(platformAudience('several', ['t1', 't2']), { audienceMode: 'GROUP', tenantIds: ['t1', 't2'] });
});

test('the link must be a page on this site', () => {
  assert.equal(messageExtras(form({ link: ' /dashboard/events ' })).actionUrl, '/dashboard/events');
  for (const link of ['https://elsewhere.org', '//elsewhere.org', 'dashboard', 'javascript:alert(1)']) {
    assert.ok(messageExtras(form({ link })).error, link);
  }
});

test('an empty link and an unticked box send nothing extra', () => {
  assert.deepEqual(messageExtras(form({ link: '' })), { actionUrl: undefined, announcement: undefined });
  assert.equal(messageExtras(form({ announcement: 'on' })).announcement, true);
});

test('a church message bound for Announcements is sent as a notification', () => {
  assert.equal(churchMessageType(true), 'NOTIFICATION');
  assert.equal(churchMessageType(undefined), 'MESSAGE');
});

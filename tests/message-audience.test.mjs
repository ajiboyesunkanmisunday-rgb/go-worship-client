import { test } from 'node:test';
import assert from 'node:assert/strict';

const { platformAudience } = await import('../lib/message-audience.ts');
const { messageExtras } = await import('../lib/notification-link.ts');

const form = (fields) => {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.append(key, value);
  return data;
};

test('with no group, a message goes to everyone or to one church', () => {
  assert.deepEqual(platformAudience('', ''), { audienceMode: 'ALL', tenantIds: undefined });
  assert.deepEqual(platformAudience('', 't1'), { audienceMode: 'INDIVIDUAL', tenantIds: ['t1'] });
});

test('a group can be limited to one church', () => {
  assert.deepEqual(platformAudience('members', 't1'), {
    audienceMode: 'GROUP',
    audienceGroups: ['CUSTOMER'],
    tenantIds: ['t1'],
  });
});

test('platform staff are never limited to a church', () => {
  assert.equal(platformAudience('platform-staff', 't1').tenantIds, undefined);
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

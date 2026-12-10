import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { isChurchOrMemberOnly, isChurchStaff, isMemberOnly, staffMayOpen, staffPages } from '../lib/church-access.ts';

test('invited staff are told apart from church admins and members', () => {
  assert.equal(isChurchStaff(['TENANT_MANAGER']), true);
  assert.equal(isChurchStaff(['ROLE_TENANT_SUPPORT']), true);
  assert.equal(isChurchStaff(['TENANT_ADMIN']), false);
  assert.equal(isChurchStaff(['TENANT_ADMIN', 'TENANT_MANAGER']), false);
  assert.equal(isChurchStaff(['CUSTOMER']), false);
  assert.equal(isChurchStaff([]), false);
});

test('managers and support look after event sign-ups and follow-ups, auditors do not', () => {
  for (const role of ['TENANT_MANAGER', 'TENANT_SUPPORT']) {
    assert.equal(staffMayOpen([role], '/ministry/event-sign-ups'), true);
    assert.equal(staffMayOpen([role], '/ministry/visitor-follow-ups'), true);
  }
  assert.equal(staffMayOpen(['TENANT_AUDITOR'], '/ministry/event-sign-ups'), false);
  assert.equal(staffMayOpen(['TENANT_AUDITOR'], '/ministry/dashboard'), true);
});

test('staff are not offered pages the API refuses them', () => {
  const pages = staffPages(['TENANT_MANAGER']);
  for (const refused of ['/ministry/media', '/ministry/events', '/ministry/settings', '/ministry/users']) {
    assert.equal(pages.includes(refused), false);
    assert.equal(staffMayOpen(['TENANT_MANAGER'], refused), false);
  }
});

test('a page under an allowed one is allowed, a page that only starts alike is not', () => {
  assert.equal(staffMayOpen(['TENANT_SUPPORT'], '/ministry/messages/abc'), true);
  assert.equal(staffMayOpen(['TENANT_SUPPORT'], '/ministry/messages-archive'), false);
});

const read = (path) => readFileSync(path, 'utf8');

test('staff screens ask only for data the API gives staff', () => {
  assert.match(read('app/ministry/(portal)/dashboard/page.tsx'), /<StaffOverview/);
  const signUps = read('app/ministry/(portal)/event-sign-ups/page.tsx');
  assert.match(signUps, /getVisitorFollowUpOptions/);
  assert.doesNotMatch(signUps, /getMemberUpcomingEvents|getTenantEvents/);
});

test('the follow-up table keeps its hidden column label inside the scroller', () => {
  assert.match(read('app/ministry/(portal)/visitor-follow-ups/page.tsx'), /relative overflow-x-auto">\s*<table/);
});

test('a member account is turned away from the church portal', () => {
  for (const roles of [['CUSTOMER'], ['ROLE_CUSTOMER'], ['GUEST']]) assert.equal(isMemberOnly(roles), true);
  for (const roles of [['TENANT_ADMIN'], ['TENANT_MANAGER'], ['CUSTOMER', 'TENANT_ADMIN'], []]) {
    assert.equal(isMemberOnly(roles), false);
  }
  assert.match(read('components/ministry/portal-shell.tsx'), /isMemberOnly\(roles\)\) return <WrongAccountNotice portal="church"/);
});

test('the church dashboard has no chat button of its own that does nothing', () => {
  assert.doesNotMatch(read('components/ministry/dashboard.tsx'), /Chat\s*<\/button>/);
});

test('members and church accounts are turned away from the platform portal', () => {
  for (const roles of [['CUSTOMER'], ['TENANT_ADMIN'], ['ROLE_TENANT_MANAGER']]) {
    assert.equal(isChurchOrMemberOnly(roles), true);
  }
  // A platform role the website has not heard of is let in; the API still decides what it may load.
  for (const roles of [['SUPER_SYSTEM_ADMIN'], ['SYSTEM_SUPPORT'], ['SYSTEM_ADMIN', 'CUSTOMER'], ['CONTENT_EDITOR'], []]) {
    assert.equal(isChurchOrMemberOnly(roles), false);
  }
  assert.match(read('components/system/portal-shell.tsx'), /isChurchOrMemberOnly\(roles\)\) return <WrongAccountNotice/);
});

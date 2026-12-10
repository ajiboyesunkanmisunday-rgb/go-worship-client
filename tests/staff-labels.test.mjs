import assert from 'node:assert/strict';
import { test } from 'node:test';
import { staffRoleLabel, staffStatusLabel } from '../lib/api/staff-labels.ts';

test('an auditor is not shown as an administrator', () => {
  assert.equal(staffRoleLabel(['SYSTEM_AUDITOR'], 'SYSTEM'), 'Auditor');
});

test('shows the most senior of several roles', () => {
  assert.equal(staffRoleLabel(['SYSTEM_SUPPORT', 'SYSTEM_ADMIN'], 'SYSTEM'), 'Admin');
});

test('claims no particular role when none is known', () => {
  assert.equal(staffRoleLabel([], 'SYSTEM'), 'Staff');
  assert.equal(staffRoleLabel([], 'SUPER_SYSTEM_ADMIN'), 'Super Admin');
});

test('an account awaiting its first password is invited, not inactive', () => {
  assert.equal(staffStatusLabel('PENDING_PASSWORD_RESET'), 'Invited');
  assert.equal(staffStatusLabel('ACTIVE'), 'Active');
  assert.equal(staffStatusLabel('SUSPENDED'), 'Inactive');
});

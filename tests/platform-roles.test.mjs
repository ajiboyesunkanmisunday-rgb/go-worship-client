import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { byRank, grantablePlatformRoles, isSystemCreated, platformRoles } from '../lib/platform-roles.ts';

const role = (code, priority, extra = {}) => ({ id: code, code, name: code, priority, active: true, authorityScope: 'SYSTEM_OWNER', ...extra });
const ROLES = [
  role('SYSTEM_AUDITOR', 20),
  role('TENANT_ADMIN', 100, { authorityScope: 'TENANT' }),
  role('SYSTEM_ADMIN', 2),
  role('SYSTEM_SUPPORT', 10),
  role('SUPER_SYSTEM_ADMIN', 1),
  role('SYSTEM_RETIRED', 30, { active: false }),
];

test('platform roles run from the most senior to the least', () => {
  assert.deepEqual(platformRoles(ROLES).map((r) => r.code), ['SUPER_SYSTEM_ADMIN', 'SYSTEM_ADMIN', 'SYSTEM_SUPPORT', 'SYSTEM_AUDITOR']);
  assert.deepEqual(byRank([{ priority: 5 }, {}, { priority: 1 }]).map((r) => r.priority), [1, 5, undefined]);
});

test('the Super System Administrator may give every role but its own', () => {
  assert.deepEqual(grantablePlatformRoles(ROLES, ['SUPER_SYSTEM_ADMIN']).map((r) => r.code), ['SYSTEM_ADMIN', 'SYSTEM_SUPPORT', 'SYSTEM_AUDITOR']);
  assert.deepEqual(grantablePlatformRoles(ROLES, ['ROLE_SUPER_SYSTEM_ADMIN']).map((r) => r.code), ['SYSTEM_ADMIN', 'SYSTEM_SUPPORT', 'SYSTEM_AUDITOR']);
});

test('every other account may give only roles ranked below its own', () => {
  assert.deepEqual(grantablePlatformRoles(ROLES, ['SYSTEM_ADMIN']).map((r) => r.code), ['SYSTEM_SUPPORT', 'SYSTEM_AUDITOR']);
  assert.deepEqual(grantablePlatformRoles(ROLES, ['SYSTEM_SUPPORT']).map((r) => r.code), ['SYSTEM_AUDITOR']);
  assert.deepEqual(grantablePlatformRoles(ROLES, ['SYSTEM_AUDITOR']), []);
  assert.deepEqual(grantablePlatformRoles(ROLES, ['SYSTEM_SUPPORT', 'SYSTEM_ADMIN']).map((r) => r.code), ['SYSTEM_SUPPORT', 'SYSTEM_AUDITOR']);
});

test('an account with no platform role gives none, and the system account is never offered', () => {
  assert.deepEqual(grantablePlatformRoles(ROLES, ['TENANT_ADMIN']), []);
  assert.deepEqual(grantablePlatformRoles(ROLES, []), []);
  assert.equal(grantablePlatformRoles([role('SUPER_SYSTEM_ADMIN', 5), role('SYSTEM_ADMIN', 2)], ['SYSTEM_ADMIN']).length, 0);
  assert.equal(isSystemCreated(['SYSTEM_ADMIN', 'ROLE_SUPER_SYSTEM_ADMIN']), true);
  assert.equal(isSystemCreated(['SYSTEM_ADMIN']), false);
});

test('the platform user screens use the rank rules', () => {
  const read = (file) => readFileSync(file, 'utf8');
  assert.match(read('components/system/user-form.tsx'), /grantablePlatformRoles\(list, held\)/);
  assert.doesNotMatch(read('app/system/(portal)/platform-users/[id]/page.tsx'), /assignSystemUserRole|Add a role/);
  assert.match(read('components/system/user-row-menu.tsx'), /DropdownMenuContent/);
  assert.doesNotMatch(read('components/system/user-form.tsx'), /'SUPER_SYSTEM_ADMIN'/);
});

test('the Super System Administrator role has no edit button', () => {
  const source = readFileSync('app/system/(portal)/roles/page.tsx', 'utf8');
  assert.match(source, /locked: isSystemCreated\(\[String\(r\.code/);
  assert.match(source, /\) : locked \? \(/);
  assert.match(source, /r\.locked \? 'View' : 'View \/ Assign permissions'/);
});

test('a platform user opens in a pop-up that holds the password reset', () => {
  const list = readFileSync('app/system/(portal)/platform-users/page.tsx', 'utf8');
  const menu = readFileSync('components/system/user-row-menu.tsx', 'utf8');
  const detail = readFileSync('components/system/platform-user-detail.tsx', 'utf8');
  assert.match(list, /<PlatformUserDialog id=\{id\}/);
  assert.match(menu, /View details/);
  assert.doesNotMatch(menu, /Reset Password|forgotPassword/);
  assert.match(detail, /Reset Password/);
});

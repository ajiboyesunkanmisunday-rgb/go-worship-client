import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const page = readFileSync(new URL('../app/system/(portal)/roles/page.tsx', import.meta.url), 'utf8');
const api = readFileSync(new URL('../lib/api/system.ts', import.meta.url), 'utf8');

test('permissions are assigned to a role through the assign request', () => {
  assert.match(api, /assignSystemRolePermissions[\s\S]{0,160}api\.put<unknown>\(`\/system\/roles\/\$\{encodeURIComponent\(id\)\}\/permissions`/);
});

test('the roles screen says assign, not edit, for permissions', () => {
  assert.match(page, /Assign permissions/);
  assert.match(page, /View \/ Assign permissions/);
  assert.doesNotMatch(page, /Edit permissions/);
  assert.doesNotMatch(page, /not available yet/);
});

test('success is reported only after the saved permissions are read back', () => {
  const confirm = page.slice(page.indexOf('const confirmAssigned'), page.indexOf('const assignPermissions'));
  assert.match(confirm, /getSystemRolePermissions/);
  assert.match(confirm, /holdsExactly/);
  assert.ok(confirm.indexOf('holdsExactly') < confirm.indexOf("toast.success('Permissions assigned.')"));
});

test('a change held for a verification code is sent again once the code is accepted', () => {
  assert.match(page, /void assignPermissions\(ids, true\)/);
});

test('permission checkboxes can be ticked straight away and saved from a changes bar', () => {
  assert.doesNotMatch(page, /setAssigning/);
  assert.match(page, /disabled=\{locked\}/);
  assert.match(page, /Save changes \(\$\{changeCount\}\)/);
  assert.match(page, /Select all/);
});

test('roles and permissions can be arranged in the reader\'s own view without calling the API', () => {
  assert.match(page, /useViewOrder\('roles'/);
  assert.match(page, /useViewOrder\('permissions'/);
  assert.match(page, /reorder=\{\{ onMove: roleOrder\.move/);
  const hook = readFileSync(new URL('../lib/use-view-order.ts', import.meta.url), 'utf8');
  assert.doesNotMatch(hook, /api\.|fetch\(/);
});

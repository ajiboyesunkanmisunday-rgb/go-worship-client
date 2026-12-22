import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const page = readFileSync(new URL('../app/system/(portal)/roles/page.tsx', import.meta.url), 'utf8');
const board = readFileSync(new URL('../components/system/role-permission-board.tsx', import.meta.url), 'utf8');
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

test('a change held for a verification code is read back once the code is accepted, not sent again', () => {
  assert.doesNotMatch(page, /assignPermissions\(ids, true\)/);
  assert.match(page, /confirmAssigned\(roleId \?\? '', ids\)/);
});

test('permission checkboxes can be ticked straight away and saved from a changes bar', () => {
  assert.doesNotMatch(page, /setAssigning/);
  assert.match(board, /disabled=\{locked\}/);
  assert.match(page, /Save changes \(\$\{changeCount\}\)/);
  assert.match(board, /Add all/);
});

test('a permission is dragged between the assigned and available lists, or moved by its checkbox', () => {
  assert.match(page, /<RolePermissionBoard/);
  assert.match(board, /draggable=\{!locked\}/);
  assert.match(board, /onDrop=/);
  assert.match(board, /type="checkbox"/);
  assert.doesNotMatch(board, /api\.|fetch\(/);
});

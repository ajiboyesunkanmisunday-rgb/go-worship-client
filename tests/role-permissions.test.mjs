import assert from 'node:assert/strict';
import { test } from 'node:test';
import { assignablePermissions } from '../lib/api/role-permissions.ts';

const permissions = [
  { id: 'platform', authorityScope: 'SYSTEM_OWNER', active: true },
  { id: 'church', authorityScope: 'TENANT', active: true },
  { id: 'retired', authorityScope: 'TENANT', active: false },
];

test('offers only the active permissions of the role scope', () => {
  assert.deepEqual(assignablePermissions(permissions, 'TENANT').map((p) => p.id), ['church']);
});

test('offers nothing when the role has no scope', () => {
  assert.deepEqual(assignablePermissions(permissions, undefined), []);
});

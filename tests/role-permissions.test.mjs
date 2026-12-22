import assert from 'node:assert/strict';
import { test } from 'node:test';
import { assignablePermissions, permissionIdsOf } from '../lib/api/role-permissions.ts';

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

test('permission ids are read from a list or from an object holding one', () => {
  assert.deepEqual([...permissionIdsOf(['a', { id: 'b' }, { code: 'c' }, ''])], ['a', 'b', 'c']);
  assert.deepEqual([...permissionIdsOf({ permissionIds: ['a'] })], ['a']);
  assert.deepEqual([...permissionIdsOf({ permissions: [{ id: 'b' }] })], ['b']);
  assert.equal(permissionIdsOf(null).size, 0);
  assert.equal(permissionIdsOf({}).size, 0);
});

test('a role holds exactly the intended permissions when only the assignable ones are compared', async () => {
  const { holdsExactly } = await import('../lib/api/role-permissions.ts');
  assert.equal(holdsExactly(new Set(['a', 'b']), ['a', 'b'], ['a', 'b', 'c']), true);
  assert.equal(holdsExactly(new Set(['a']), ['a', 'b'], ['a', 'b', 'c']), false);
  assert.equal(holdsExactly(new Set(['a', 'b', 'c']), ['a', 'b'], ['a', 'b', 'c']), false);
  assert.equal(holdsExactly(new Set(['a', 'other']), ['a'], ['a', 'b']), true);
  assert.equal(holdsExactly(new Set(), [], ['a']), true);
});

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { isStaffOnlyAccount } from '../lib/portal.ts';

test('administrator accounts have no member records', () => {
  assert.equal(isStaffOnlyAccount(['TENANT_ADMIN']), true);
  assert.equal(isStaffOnlyAccount(['SYSTEM_ADMIN']), true);
});

test('members, guests and unknown sessions see the member pages', () => {
  assert.equal(isStaffOnlyAccount(['CUSTOMER']), false);
  assert.equal(isStaffOnlyAccount(['CUSTOMER_GUEST']), false);
  assert.equal(isStaffOnlyAccount(['TENANT_STAFF', 'CUSTOMER']), false);
  assert.equal(isStaffOnlyAccount([]), false);
});

test('the member home, giving and sermons explain this instead of failing to load', () => {
  for (const section of ['(home)', 'givings', 'sermons']) {
    const layout = readFileSync(`app/dashboard/${section}/layout.tsx`, 'utf8');
    assert.match(layout, /<MemberOnly /, section);
  }
});

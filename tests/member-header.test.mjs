import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';

// Members are refused the church's branding record, which only admins may read.
test('the member header takes the church name from the public site', () => {
  const header = readFileSync('components/shared/header.tsx', 'utf8');
  assert.doesNotMatch(header, /getTenantBranding/);
  assert.match(header, /useSiteContext\(\)/);
});

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const source = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');

test('activating a church brand saves it with status ACTIVE instead of calling the activate endpoint', () => {
  const api = source('lib/api/tenant.ts');
  assert.match(api, /export async function activateTenantBranding\(current: TenantBrandingFull\)/);
  assert.match(api, /updateTenantBranding\(\{ \.\.\.current, status: 'ACTIVE' \}\)/);
  assert.doesNotMatch(api, /api\.patch<TenantBrandingFull>\('\/tenant\/branding\/activate'\)/);
});

test('the Activate button passes the saved brand', () => {
  assert.match(source('app/ministry/(portal)/branding/page.tsx'), /activateTenantBranding\(loaded\.data!\)/);
});

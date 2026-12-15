import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';

const read = (file) => readFileSync(file, 'utf8');

test('the platform filter tabs use the stacked tabs', () => {
  for (const file of [
    'app/system/(portal)/tenants/page.tsx',
    'app/system/(portal)/platform-users/page.tsx',
    'app/system/(portal)/audit-logs/page.tsx',
    'app/system/(portal)/roles/page.tsx',
  ]) {
    const source = read(file);
    assert.match(source, /<StackTabs\b/, file);
    assert.doesNotMatch(source, /rounded-full px-4 py-1\.5/, file);
  }
});

test('the stacked tabs are keyboard operable and take their colours from the brand variables', () => {
  const source = read('components/shared/stack-tabs.tsx');
  assert.match(source, /role="tablist"/);
  assert.match(source, /aria-selected/);
  assert.match(source, /ArrowRight/);
  assert.match(source, /ArrowLeft/);
  assert.doesNotMatch(source, /#[0-9a-fA-F]{3,6}\b/);
});

test('the tenant page has one Overview tab and no separate Management tab', () => {
  const source = read('components/system/tenant-detail.tsx');
  assert.doesNotMatch(source, /'Management'/);
  assert.match(source, /<AdministratorCard\b/);
  assert.match(source, /<TenantRegistration\b/);
});

test('the tenant page keeps only tenant management tabs', () => {
  const source = read('components/system/tenant-detail.tsx');
  assert.match(source, /const TABS = \['Overview', 'Subscription', 'Domain'\] as const;/);
  for (const church of ['Members', 'Giving', 'Groups', 'Events', 'Media']) {
    assert.doesNotMatch(source, new RegExp(`'${church}'`));
  }
});

test('the tenant list and page show no member or giving figures', () => {
  assert.doesNotMatch(read('app/system/(portal)/tenants/page.tsx'), /'Members'|'Revenue'|totalGiving/);
  assert.doesNotMatch(read('components/system/tenant-detail.tsx'), /Church Members|Total Giving/);
});

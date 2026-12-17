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

test('the tenant list offers a status tab only when a tenant has that status', () => {
  const source = read('app/system/(portal)/tenants/page.tsx');
  assert.match(source, /tenants\.some\(\(t\) => t\.status === status\)/);
});

test('the tenant creation form groups its fields into cards and keeps buttons at the standard size', () => {
  const source = read('components/system/create-tenant-wizard.tsx');
  for (const title of ['Church', 'Web address', 'Contact and region', 'Primary administrator']) {
    assert.match(source, new RegExp(`title="${title}"|<SectionHeading>${title}</SectionHeading>`), title);
  }
  assert.doesNotMatch(source, /h-\[48px\]|w-\[280px\]/);
});

test('searchable lists filter the rows already loaded and say when nothing matches', () => {
  for (const file of [
    'app/system/(portal)/communications-sent/page.tsx',
    'app/ministry/(portal)/communications-sent/page.tsx',
    'app/ministry/(portal)/notification-campaigns/page.tsx',
    'app/ministry/(portal)/roles/page.tsx',
    'app/system/(portal)/site-templates/page.tsx',
  ]) {
    const source = readFileSync(file, 'utf8');
    assert.match(source, /<ListSearch /, file);
    assert.match(source, /matchesSearch\(query,/, file);
    assert.match(source, /<EmptyState title=\{`No [a-z ]+ match “\$\{query\.trim\(\)\}”`\}/, file);
  }
});

test('the tenant first-login invitation is always shown and grayed out when it cannot be sent', () => {
  const source = readFileSync('components/system/tenant-detail.tsx', 'utf8');
  assert.match(source, /First-login invitation/);
  assert.match(source, /disabled=\{!data\.canReissueInvitation \|\| reissuing\}/);
  assert.match(source, /Refresh details/);
  assert.doesNotMatch(source, /\{data\.canReissueInvitation && \(/);
});

test('the template library sets each kind of template in its own banded group', () => {
  const source = readFileSync('app/system/(portal)/template-library/page.tsx', 'utf8');
  assert.match(source, /<TemplateGroup\s+title="System owner templates"[^>]*tone="platform"/);
  assert.match(source, /<TemplateGroup\s+title="Church & community templates"[^>]*tone="church"/);
  assert.match(source, /text-section-title/);
});

test('the church portal shares the newer designs', () => {
  const templates = readFileSync('app/ministry/(portal)/site-templates/page.tsx', 'utf8');
  assert.match(templates, /<TemplateCard/);
  assert.match(templates, /<ListSearch /);
  assert.doesNotMatch(templates, /<table/);
  for (const file of ['components/ministry/settings-content.tsx', 'components/ministry/analytics-content.tsx']) {
    assert.match(readFileSync(file, 'utf8'), /<StackTabs tabs=\{TABS\}/, file);
  }
  assert.match(readFileSync('app/ministry/(portal)/announcements/page.tsx', 'utf8'), /<SectionHeading/);
});

test('portal forms end with buttons sized to their labels, not full-width ones', () => {
  for (const file of [
    'components/ministry/new-message-form.tsx',
    'components/ministry/add-member.tsx',
    'app/ministry/(portal)/members/[id]/edit/page.tsx',
    'components/ministry-admin/event-form.tsx',
    'components/sermon-admin/sermon-form.tsx',
    'components/sermon-admin/series-form.tsx',
    'components/system/plan-form.tsx',
    'components/system/user-form.tsx',
  ]) {
    const source = readFileSync(file, 'utf8');
    assert.match(source, /<FormActions/, file);
    assert.doesNotMatch(source, /type="submit"[^>]*w-full/, file);
  }
});

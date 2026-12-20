import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

const POPUPS = [
  'system/tenants/create',
  'system/tenants/[id]',
  'system/platform-users/create',
  'system/platform-users/[id]',
  'system/plans/create',
  'system/plans/[id]/edit',
  'ministry/members/add',
  'ministry/members/[id]',
  'ministry/members/[id]/edit',
  'ministry/members/[id]/contributions',
  'ministry/admin-management/[id]',
  'ministry/admin-management/create',
  'ministry/users/invite',
  'ministry/media/new',
  'ministry/media/series/new',
  'ministry/events/create',
  'ministry/events/edit/[id]',
  'ministry/communication/new',
];

test('records and forms in the portals open over the page that linked to them', () => {
  for (const url of POPUPS) {
    const [portal, ...rest] = url.split('/');
    assert.ok(existsSync(`app/@modal/(.)${url}/page.tsx`), `no pop-up for ${url}`);
    assert.ok(existsSync(`app/${portal}/(portal)/${rest.join('/')}/page.tsx`), `no page for ${url}`);
  }
});

test('a form leaves through the pop-up it is in', () => {
  for (const file of [
    'components/system/user-form.tsx',
    'components/system/plan-form.tsx',
    'components/system/create-tenant-wizard.tsx',
    'components/ministry/add-member.tsx',
    'components/ministry/new-message-form.tsx',
    'components/sermon-admin/sermon-form.tsx',
    'components/ministry-admin/event-form.tsx',
  ]) {
    assert.doesNotMatch(readFileSync(file, 'utf8'), /router\.push\(back/, file);
  }
});

test('subscription history opens in a pop-up and is labelled once', () => {
  const page = readFileSync('app/system/(portal)/tenant-subscriptions/page.tsx', 'utf8');
  assert.match(page, /<RecordDialog/);
  assert.doesNotMatch(page, /View history/);
});

test('a page shown under a dialog title does not repeat it', () => {
  assert.match(readFileSync('components/shared/popup.tsx', 'utf8'), /\[data-page-heading\]\]:hidden/);
  for (const file of [
    'components/system/create-tenant-wizard.tsx',
    'components/shared/financial-history.tsx',
    'components/shared/contribution-history.tsx',
    'app/ministry/(portal)/users/invite/page.tsx',
    'app/ministry/(portal)/media/series/new/page.tsx',
  ]) {
    assert.match(readFileSync(file, 'utf8'), /data-page-heading/, file);
  }
});

test('a pop-up shows one way to close it', () => {
  assert.match(readFileSync('components/shared/popup.tsx', 'utf8'), /if \(inPopup\) return null;/);
  for (const file of [
    'components/system/user-form.tsx',
    'components/system/plan-form.tsx',
    'components/ministry/view-account.tsx',
    'components/ministry/member-overview.tsx',
    'components/ministry/add-member.tsx',
    'components/ministry/new-message-form.tsx',
    'components/sermon-admin/sermon-form.tsx',
    'components/ministry-admin/event-form.tsx',
    'app/ministry/(portal)/members/[id]/edit/page.tsx',
  ]) {
    const source = readFileSync(file, 'utf8');
    assert.match(source, /<BackArrow /, file);
    assert.doesNotMatch(source, /aria-label="Go back"/, file);
  }
});

import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { test } from 'node:test';
import { dashboardLink } from '../lib/dashboard-links.ts';

const pages = new Set(
  readdirSync(new URL('../app', import.meta.url), { recursive: true })
    .filter((file) => file.endsWith('page.tsx'))
    .map((file) => `/${file}`.replace(/\/page\.tsx$/, '').replace(/\/\([a-z-]+\)/g, ''))
);

const ACTIONS = ['MANAGE_TENANT', 'UNLOCK_USER', 'VIEW_AUDIT', 'RETRY_PAYMENT', 'ENROLL_MFA', 'SEND_MESSAGE',
  'MANAGE_CAMPUS', 'CREATE_DONATION', 'VIEW_DONATION', 'MANAGE_FUND', 'CREATE_EVENT', 'VIEW_CAMPAIGN', 'UPDATE_PROFILE'];

test('every dashboard action that is linked leads to a page that exists', () => {
  for (const portal of ['system', 'ministry']) {
    for (const action of ACTIONS) {
      const link = dashboardLink(portal, action);
      if (link) assert.ok(pages.has(link), `${portal} ${action} leads to ${link}`);
    }
  }
});

test('the church dashboard links gifts and events', () => {
  assert.equal(dashboardLink('ministry', 'VIEW_DONATION'), '/ministry/donations');
  assert.equal(dashboardLink('ministry', 'CREATE_EVENT'), '/ministry/events');
});

test('an alert with only an address is translated to our page', () => {
  assert.equal(dashboardLink('system', undefined, '/system/audit'), '/system/audit-logs');
  assert.equal(dashboardLink('ministry', undefined, '/tenant/invoices'), '/ministry/subscription-history');
});

test('offers no link for something there is no page for', () => {
  assert.equal(dashboardLink('system', 'DONATE'), null);
  assert.equal(dashboardLink('ministry', undefined, '/unknown'), null);
});

test('the platform menu lists tenant subscriptions once', async () => {
  const { readFileSync } = await import('node:fs');
  const menu = readFileSync('components/system/portal-shell.tsx', 'utf8');
  assert.match(menu, /\/system\/tenant-subscriptions/);
  assert.doesNotMatch(menu, /\/system\/subscription-history/);
});

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { siteLinks } from '../lib/api/site-links.ts';

const link = (route) => ({ label: route, route });
const routes = (links, slugs = []) => siteLinks(links, slugs).map((l) => l.route);

test('leaves out links to pages the website does not have', () => {
  assert.deepEqual(routes([link('/give'), link('/contact'), link('/pages/pricing')]), ['/contact']);
});

test('keeps a template page that has content', () => {
  assert.deepEqual(routes([link('/pages/platform')], ['platform']), ['/pages/platform']);
});

test('points sign-in and registration at the pages that handle them', () => {
  assert.deepEqual(routes([link('/login'), link('/register/church')]), ['/auth/login', '/auth/signup']);
  assert.deepEqual(routes([link('/register/tenant')]), ['/auth/register-church']);
});

test('keeps web addresses and ignores entries without a label', () => {
  assert.deepEqual(routes([link('https://example.org/give'), { route: '/contact' }, null]), [
    'https://example.org/give',
  ]);
  assert.deepEqual(siteLinks(undefined, []), []);
});

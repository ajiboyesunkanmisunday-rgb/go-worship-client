import assert from 'node:assert/strict';
import { test } from 'node:test';
import { accountLink, createAccountHref, headerLinks } from '../lib/header-links.ts';
import { siteLinks } from '../lib/api/site-links.ts';

const link = (label, route) => ({ label, route });
const labels = (items) => headerLinks(items).map((item) => item.label);

test("shows the template's pages and the church's own, each once", () => {
  const template = [link('Home', '/'), link('Our story', '/pages/about'), link('Sign in', '/login')];
  const portal = [link('Home', '/'), link('Events', '/events'), link('Story again', '/pages/about')];
  assert.deepEqual(labels(siteLinks([...template, ...portal], ['about'])), ['Our story', 'Events', 'Contact us']);
});

test("keeps the template's own contact link", () => {
  assert.deepEqual(labels([link('Contact', '/contact')]), ['Contact']);
});

test('keeps the link to the plans page', () => {
  assert.deepEqual(siteLinks([link('Plans', '/plans')], []), [{ label: 'Plans', route: '/plans' }]);
});

test('offers an account to match the site visited', () => {
  assert.equal(accountLink({ contextType: 'SYSTEM_OWNER' }).href, '/auth/register-church');
  assert.equal(accountLink({ contextType: 'TENANT' }).href, '/auth/signup');
  assert.equal(accountLink({ contextType: 'TENANT', registration: { customerRegistration: false } }), null);
  assert.equal(accountLink(null), null);
});

test('creating an account on the platform address registers a church', () => {
  assert.equal(createAccountHref({ contextType: 'SYSTEM_OWNER' }), '/auth/register-church');
  assert.equal(createAccountHref({ contextType: 'TENANT' }), '/auth/signup');
  assert.equal(createAccountHref(null, '/auth/signup'), '/auth/signup');
});

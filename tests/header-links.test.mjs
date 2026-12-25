import assert from 'node:assert/strict';
import { test } from 'node:test';
import { accountLink, createAccountHref, headerLinks, headerMenu } from '../lib/header-links.ts';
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

const page = (label, href) => ({ label, href });
const names = (entries) => entries.map((entry) => entry.children ? `${entry.label}: ${entry.children.map((child) => child.label).join(' + ')}` : entry.label);

test('a church header with eight pages shrinks to five entries with related pages together', () => {
  const menu = headerMenu([
    page('Our story', '/pages/about'),
    page('Plan a visit', '/pages/visit'),
    page('Community', '/pages/community'),
    page('Support', '/pages/support'),
    page('Messages & sermons', '/sermons'),
    page('Worship online', '/live'),
    page('Events', '/events'),
    page('Contact us', '/contact'),
  ]);
  assert.deepEqual(names(menu), [
    'Our story: Our story + Plan a visit',
    'Community: Community + Support',
    'Messages & sermons: Messages & sermons + Worship online',
    'Events',
    'Contact us',
  ]);
});

test('a lone page stays a plain link and contact stays last', () => {
  const menu = headerMenu([page('Contact us', '/contact'), page('Events', '/events')]);
  assert.deepEqual(names(menu), ['Events', 'Contact us']);
  assert.equal(menu[0].children, undefined);
});

test('pages that fit no group are folded under More once there are too many', () => {
  const menu = headerMenu([
    page('Events', '/events'),
    page('Gallery', '/gallery'),
    page('Shop', '/shop'),
    page('Blog', '/blog'),
    page('Careers', '/careers'),
    page('Contact us', '/contact'),
  ]);
  assert.equal(menu.length, 5);
  assert.deepEqual(names(menu).slice(-2), ['More: Blog + Careers', 'Contact us']);
});

test('every page stays reachable from the menu', () => {
  const input = ['Our story', 'Plan a visit', 'Community', 'Support', 'Messages & sermons', 'Worship online', 'Events', 'Gallery', 'Shop', 'Contact us']
    .map((label, i) => page(label, label === 'Contact us' ? '/contact' : `/p${i}`));
  const reachable = headerMenu(input).flatMap((entry) => entry.children ?? [entry]).map((entry) => entry.href).sort();
  assert.deepEqual(reachable, input.map((entry) => entry.href).sort());
});

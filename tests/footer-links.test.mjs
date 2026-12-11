import assert from 'node:assert/strict';
import { test } from 'node:test';
import { informationLinks, socialHandleLink } from '../lib/footer-links.ts';

const route = (links, label) => links.find((link) => link.label === label).route;

test('uses a saved web address and falls back to the site page', () => {
  const links = informationLinks({ termsUrl: 'https://church.org/rules' });
  assert.equal(route(links, 'Terms'), 'https://church.org/rules');
  assert.equal(route(links, 'Privacy'), '/privacy');
  assert.equal(route(links, 'Home'), '/');
  assert.equal(route(links, 'Downloads'), '/downloads');
});

test('ignores addresses that are not plain web addresses', () => {
  for (const termsUrl of ['javascript:alert(1)', 'https://name:secret@church.org', 'church.org', '']) {
    assert.equal(route(informationLinks({ termsUrl }), 'Terms'), '/terms');
  }
});

test('links only a valid social handle', () => {
  assert.equal(socialHandleLink('@gracechurch').route, 'https://x.com/gracechurch');
  assert.equal(socialHandleLink('grace church'), undefined);
  assert.equal(socialHandleLink(undefined), undefined);
});

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sitePhotos, templatePhotos } from '../lib/api/site-photos.ts';

const jpeg = 'data:image/jpeg;base64,/9j/4AAQSkZJRg==';
const content = { templateCode: 'BEACON', metadata: { bundledImages: { hero: jpeg, detail: jpeg } } };
const site = (assets = []) => ({ siteTemplate: { content }, brand: { assets } });

test("shows the template's own photos when nothing is uploaded", () => {
  const photos = sitePhotos(site());
  assert.match(photos.hero, /^\/bff\/site-photo\/hero\?v=BEACON-/);
  assert.match(photos.detail, /^\/bff\/site-photo\/detail\?v=BEACON-/);
  assert.equal(photos.signIn, photos.hero);
});

test('an uploaded photo replaces the one from the template', () => {
  const photos = sitePhotos(
    site([
      { category: 'OG_IMAGE', url: '/api/v1/public/site/brand-assets/home' },
      { category: 'LOGIN_BACKGROUND', url: '/api/v1/public/site/brand-assets/door' },
    ])
  );
  assert.equal(photos.hero, '/api/v1/public/site/brand-assets/home');
  assert.equal(photos.signIn, '/api/v1/public/site/brand-assets/door');
});

test('ignores removed uploads and unusable addresses', () => {
  const photos = sitePhotos(
    site([
      { category: 'OG_IMAGE', url: '/old', active: false },
      { category: 'LOGIN_BACKGROUND', url: 'javascript:alert(1)' },
    ])
  );
  assert.match(photos.hero, /^\/bff\/site-photo\/hero/);
});

test('accepts only JPEG data from a template', () => {
  const bad = { metadata: { bundledImages: { hero: 'data:image/svg+xml;base64,PHN2Zz4=', detail: 'https://x.test/a.jpg' } } };
  assert.deepEqual(templatePhotos(bad), { hero: undefined, detail: undefined });
});

test('a template without photos shows none', () => {
  assert.deepEqual(sitePhotos({}), { hero: undefined, detail: undefined, signIn: undefined });
});

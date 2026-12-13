import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sitePhotos, slotImage, templatePhotos } from '../lib/api/site-photos.ts';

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

test('the landing image and the sign-in background do not stand in for each other', () => {
  const home = sitePhotos(site([{ category: 'OG_IMAGE', url: '/home' }]));
  assert.equal(home.hero, '/home');
  assert.match(home.signIn, /^\/bff\/site-photo\/hero/);

  const door = sitePhotos(site([{ category: 'LOGIN_BACKGROUND', url: '/door' }]));
  assert.equal(door.signIn, '/door');
  assert.match(door.hero, /^\/bff\/site-photo\/hero/);
});

test('describes what visitors see for each image place', () => {
  const assets = [{ id: 'a1', category: 'LOGO_MARK', url: '/mark', fileName: 'mark.png' }];
  assert.deepEqual(slotImage('LOGO_MARK', assets), { state: 'saved', src: '/mark', fileName: 'mark.png', id: 'a1' });
  assert.deepEqual(slotImage('LOGO', assets), { state: 'standin', src: '/mark', standIn: 'LOGO_MARK' });
  assert.deepEqual(slotImage('LOGO_DARK', assets), { state: 'standin', src: '/mark', standIn: 'LOGO_MARK' });
  assert.deepEqual(slotImage('OG_IMAGE', assets, jpeg), { state: 'template', src: jpeg });
  assert.deepEqual(slotImage('OG_IMAGE', assets), { state: 'empty' });
  assert.deepEqual(slotImage('FAVICON', assets), { state: 'standard', src: '/icon.svg' });
  assert.deepEqual(slotImage('APPLE_TOUCH_ICON', assets), { state: 'empty' });
  assert.deepEqual(slotImage('LOGO', [{ category: 'LOGO', url: '//elsewhere.test/x.png' }]), { state: 'empty' });
});

test('a picture chosen in the template comes before an upload and the one it came with', () => {
  const picture = (letter) => `data:image/jpeg;base64,/9j/${letter.repeat(8)}`;
  const content = { templateCode: 'A', metadata: { bundledImages: { hero: picture('A') }, siteImages: { hero: picture('B') } } };
  const brand = { assets: [{ category: 'OG_IMAGE', url: '/uploads/og.jpg' }] };
  assert.equal(templatePhotos(content).hero, picture('B'));
  assert.equal(sitePhotos({ siteTemplate: { content }, brand }, true).hero, picture('B'));
  const bundled = { ...content, metadata: { bundledImages: content.metadata.bundledImages } };
  assert.equal(sitePhotos({ siteTemplate: { content: bundled }, brand }, true).hero, '/uploads/og.jpg');
});

test('replacing a chosen picture changes the address it is fetched from', () => {
  const address = (letter) =>
    sitePhotos({ siteTemplate: { content: { metadata: { siteImages: { hero: `data:image/jpeg;base64,/9j/${letter.repeat(8)}` } } } } }).hero;
  assert.notEqual(address('A'), address('B'));
});

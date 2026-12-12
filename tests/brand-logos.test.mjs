import assert from 'node:assert/strict';
import { test } from 'node:test';
import { brandLogos } from '../lib/api/site-photos.ts';

const asset = (category, url, active = true) => ({ category, url, active });

test('uses the dark logo and the mark an account uploaded', () => {
  const brand = { assets: [asset('LOGO', '/a/logo'), asset('LOGO_DARK', '/a/dark'), asset('LOGO_MARK', '/a/mark')] };
  assert.deepEqual(brandLogos(brand), { logoUrl: '/a/logo', darkLogoUrl: '/a/dark', markUrl: '/a/mark' });
});

test('falls back to the main logo, and ignores a withdrawn upload', () => {
  const brand = { logoUrl: '/a/main', assets: [asset('LOGO_MARK', '/a/old', false)] };
  assert.deepEqual(brandLogos(brand), { logoUrl: '/a/main', darkLogoUrl: undefined, markUrl: '/a/main' });
});

test('a mark stands in where there is no other logo', () => {
  assert.equal(brandLogos({ assets: [asset('LOGO_MARK', '/a/mark')] }).logoUrl, '/a/mark');
});

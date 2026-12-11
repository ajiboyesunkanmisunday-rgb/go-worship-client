import assert from 'node:assert/strict';
import { test } from 'node:test';
import { brandImageProblem } from '../lib/brand-asset.ts';

const MB = 1024 * 1024;

test('accepts a supported image within the size limit', () => {
  assert.equal(brandImageProblem('LOGO', 'Primary logo', { size: MB, type: 'image/png' }), null);
});

test('rejects the wrong type, an empty file and an oversized file', () => {
  for (const file of [
    { size: MB, type: 'application/pdf' },
    { size: 0, type: 'image/png' },
    { size: 6 * MB, type: 'image/png' },
  ]) {
    assert.match(brandImageProblem('LOGO', 'Primary logo', file), /Primary logo.*5 MB/);
  }
});

test('rejects an unknown image location', () => {
  assert.ok(brandImageProblem('BANNER', 'Banner', { size: MB, type: 'image/png' }));
});

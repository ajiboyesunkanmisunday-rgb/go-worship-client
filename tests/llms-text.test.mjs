import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { LLMS_TEXT } from '../lib/llms-text.ts';

test('links only to pages that exist', () => {
  const paths = [...LLMS_TEXT.matchAll(/\]\(https:\/\/go-worship\.com\/([^)]*)\)/g)].map((match) => match[1]);
  assert.ok(paths.length > 0);
  for (const path of paths) {
    assert.ok(existsSync(new URL(`../app/${path ? `${path}/` : ''}page.tsx`, import.meta.url)), `no page for /${path}`);
  }
});

test('keeps what is not available apart from what it offers', () => {
  const offered = LLMS_TEXT.slice(0, LLMS_TEXT.indexOf('## Not available yet'));
  assert.ok(offered.length > 0);
  assert.doesNotMatch(offered, /online giving|mobile app|groups/i);
});

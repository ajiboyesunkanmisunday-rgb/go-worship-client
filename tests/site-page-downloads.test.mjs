import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sitePageDownloads, sitePageFileHref } from '../lib/site-page-downloads.ts';

test('sends API file addresses through this site', () => {
  assert.equal(
    sitePageFileHref('/api/v1/public/site-pages/terms/download?format=text'),
    '/bff/gw/public/site-pages/terms/download?format=text'
  );
});

test('refuses addresses that are neither a page file nor secure', () => {
  for (const url of ['javascript:alert(1)', 'http://elsewhere.test/file', '/api/v1/system/users', undefined]) {
    assert.equal(sitePageFileHref(url), undefined);
  }
});

test('labels the downloads a page offers', () => {
  const links = sitePageDownloads({
    mode: 'TEXT',
    downloadUrl: '/api/v1/public/site-pages/terms/download',
    textDownloadUrl: '/api/v1/public/site-pages/terms/download?format=text',
  });
  assert.deepEqual(links.map((link) => link.label), ['Download PDF', 'Download text']);
  assert.deepEqual(sitePageDownloads({ mode: 'TEXT' }), []);
});

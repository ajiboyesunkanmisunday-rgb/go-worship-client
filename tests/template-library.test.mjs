import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { installedCopy } from '../lib/api/library-copy.ts';

const api = readFileSync('lib/api/system.ts', 'utf8');

test('the catalog that churches browse includes uploaded templates', () => {
  const catalog = api.slice(api.indexOf('export async function getTemplateCatalog'));
  assert.match(catalog.slice(0, catalog.indexOf('\n}')), /'\/template-library\/uploads'/);
  const page = readFileSync('app/ministry/(portal)/template-library/page.tsx', 'utf8');
  assert.match(page, /getTemplateCatalog\(\)/);
});

test('an installed copy is no longer marked as a library entry', () => {
  const uploaded = { schemaVersion: '1.0.0', metadata: { libraryEntry: true, audience: 'TENANT' } };
  assert.deepEqual(installedCopy(uploaded, 'GOLDEN_HOUR_LIB').metadata, {
    libraryEntry: false,
    audience: 'TENANT',
    libraryOrigin: 'GOLDEN_HOUR_LIB',
  });
  assert.equal(uploaded.metadata.libraryEntry, true);
});

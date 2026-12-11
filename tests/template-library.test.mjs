import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const api = readFileSync('lib/api/system.ts', 'utf8');

test('the catalog that churches browse includes uploaded templates', () => {
  const catalog = api.slice(api.indexOf('export async function getTemplateCatalog'));
  assert.match(catalog.slice(0, catalog.indexOf('\n}')), /'\/template-library\/uploads'/);
  const page = readFileSync('app/ministry/(portal)/template-library/page.tsx', 'utf8');
  assert.match(page, /getTemplateCatalog\(\)/);
});

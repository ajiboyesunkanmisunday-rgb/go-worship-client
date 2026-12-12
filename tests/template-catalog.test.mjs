import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { browseCatalog, catalogCollections, isNewDesign, libraryCopyJson } from '../lib/template-catalog.ts';

const designs = [
  { id: 'ATLAS', name: 'Atlas', collection: 'Platform provider', version: '1.2.0', createdAt: '2026-11-26T19:30:00Z' },
  { id: 'BEACON', name: 'Beacon', collection: 'Mosaic', version: '1.10.0', createdAt: '2026-09-01T00:00:00Z' },
  { id: 'CEDAR_LIB', name: 'Cedar', collection: 'Uploaded', version: '1.0.0', createdAt: '' },
];
const names = (options) =>
  browseCatalog(designs, { search: '', collection: 'all', sort: 'newest', ...options }).map((d) => d.name);

test('collections are the ones the designs have, and each one finds its designs', () => {
  assert.deepEqual(catalogCollections(designs), ['Mosaic', 'Platform provider', 'Uploaded']);
  for (const collection of catalogCollections(designs)) assert.equal(names({ collection }).length, 1, collection);
});

test('designs are ordered by date, name and version', () => {
  assert.deepEqual(names({ sort: 'newest' }), ['Atlas', 'Beacon', 'Cedar']);
  assert.deepEqual(names({ sort: 'oldest' }), ['Cedar', 'Beacon', 'Atlas']);
  assert.deepEqual(names({ sort: 'name_desc' }), ['Cedar', 'Beacon', 'Atlas']);
  assert.deepEqual(names({ sort: 'version' }), ['Beacon', 'Atlas', 'Cedar']);
});

test('search matches the name or the collection', () => {
  assert.deepEqual(names({ search: ' provider ' }), ['Atlas']);
  assert.deepEqual(names({ search: 'ceda' }), ['Cedar']);
});

test('a design is new for one calendar month', () => {
  const now = new Date('2026-03-31T12:00:00Z');
  assert.equal(isNewDesign('2026-02-28T12:00:00Z', now), true);
  assert.equal(isNewDesign('2026-02-28T11:59:00Z', now), false);
  assert.equal(isNewDesign('2026-04-01T00:00:00Z', now), false);
  assert.equal(isNewDesign('', now), false);
  assert.equal(isNewDesign(undefined, now), false);
});

test('an editable copy keeps the design and names its origin, not its date', () => {
  const copy = JSON.parse(
    libraryCopyJson({ id: 'ATLAS', version: '1.2.0', content: { views: {}, metadata: { libraryAddedAt: '2026-01-01' } } })
  );
  assert.deepEqual(copy, { views: {}, metadata: { templateVersion: '1.2.0', libraryOrigin: 'ATLAS' } });
});

test('churches are not offered designs made for the platform', () => {
  const page = readFileSync('app/ministry/(portal)/template-library/page.tsx', 'utf8');
  assert.match(page, /design\.providerType !== 'system'/);
});

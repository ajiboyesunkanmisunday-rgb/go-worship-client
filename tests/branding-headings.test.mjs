import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';

const read = (file) => readFileSync(file, 'utf8');
const PAGES = ['app/system/(portal)/branding/page.tsx', 'app/ministry/(portal)/branding/page.tsx', 'components/shared/brand-images.tsx'];

test('every branding section heading uses the shared heading', () => {
  for (const file of PAGES) {
    const source = read(file);
    assert.match(source, /<SectionHeading>/, file);
    assert.doesNotMatch(source, /<h2\b/, file);
  }
});

test('the brand summary shows no colour swatches; colours belong to the colour sections', () => {
  const source = read('components/shared/brand-summary.tsx');
  assert.doesNotMatch(source, /colours|background: value/);
  for (const file of PAGES.slice(0, 2)) assert.doesNotMatch(read(file), /Primary colour/, file);
});

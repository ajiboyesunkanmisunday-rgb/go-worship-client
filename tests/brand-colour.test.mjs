import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

// The blues of the original design. A class or SVG paint that names one stays
// that colour whatever the brand is; use the brand-* classes instead.
const FIXED_THEME_COLOUR = /(-\[|(fill|stroke)=")#(243f84|152242|1e40af|1e3a5f|2b2a7f)\b/i;

const sources = ['app', 'components'].flatMap((root) =>
  readdirSync(root, { recursive: true })
    .filter((name) => name.endsWith('.tsx'))
    .map((name) => join(root, name))
);

test('screens take the theme colour from the brand', () => {
  const fixed = sources.filter((file) => FIXED_THEME_COLOUR.test(readFileSync(file, 'utf8')));

  assert.deepEqual(fixed, []);
});

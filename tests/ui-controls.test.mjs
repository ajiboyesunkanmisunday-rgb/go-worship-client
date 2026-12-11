import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(path, 'utf8');

test('small buttons keep space between the label and the edge', () => {
  assert.match(read('components/ui/button.tsx'), /sm: cn\(\s*'[^']*\bpx-4\b/);
});

test('the church menu keeps only one section open', () => {
  assert.match(read('components/ministry/portal-shell.tsx'), /open === idx \? null : idx/);
});

test('the floating chat button does not cover the end of a church page', () => {
  assert.match(read('components/ministry/portal-shell.tsx'), /<main className="[^"]*\bpb-24\b/);
});

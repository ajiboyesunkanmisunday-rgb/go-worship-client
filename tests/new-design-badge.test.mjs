import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const source = readFileSync(new URL('../components/landing/template-design-details.tsx', import.meta.url), 'utf8');

test('the New label on a recent template design is red', () => {
  const badge = source.slice(source.indexOf('export function NewDesignBadge'), source.indexOf('export function TemplateDesignDetails'));
  assert.match(badge, /bg-brand-red/);
  assert.doesNotMatch(badge, /bg-brand-(navy|blue)/);
});

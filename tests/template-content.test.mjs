import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseTemplateContent } from '../lib/template-content.ts';

test('reads a template with its three parts', () => {
  const template = { designTokens: {}, applicationShell: {}, views: { home: {} } };
  assert.deepEqual(parseTemplateContent(JSON.stringify(template)), template);
});

test('says why text cannot be used', () => {
  assert.throws(() => parseTemplateContent('{'), /not valid JSON/);
  assert.throws(() => parseTemplateContent('[]'), /must include/);
  assert.throws(() => parseTemplateContent('{"designTokens":{},"views":{}}'), /must include/);
});

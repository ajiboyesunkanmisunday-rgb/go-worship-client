import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readTemplateFile, requireSameTemplate } from '../lib/template-content.ts';
import { newVersionNumber } from '../lib/template-text.ts';

const template = {
  schemaVersion: '1.0.0',
  templateCode: 'GOLDEN_HOUR',
  templateType: 'WEB',
  designTokens: { borderRadius: '1rem' },
  applicationShell: { navigation: [] },
  views: { tenantLanding: {} },
  metadata: { draftName: 'Golden Hour', description: 'Plum and gold.', templateVersion: '1.0.0', audience: 'TENANT' },
};
const read = (changes) => readTemplateFile(JSON.stringify({ ...template, ...changes }));

test('a file gives the details of its template', () => {
  const file = read({});
  assert.deepEqual(
    { ...file, text: JSON.parse(file.text) },
    {
      text: template,
      code: 'GOLDEN_HOUR',
      templateType: 'WEB',
      schemaVersion: '1.0.0',
      templateVersion: '1.0.0',
      name: 'Golden Hour',
      description: 'Plum and gold.',
      audience: 'TENANT',
    }
  );
});

test('the church and platform designs kept for upload are accepted', async () => {
  const { existsSync, readFileSync } = await import('node:fs');
  for (const path of ['template-uploads/golden-hour-church.json', 'template-uploads/lantern-platform.json']) {
    if (existsSync(path)) assert.ok(readTemplateFile(readFileSync(path, 'utf8')).name, path);
  }
});

test('a file that is not a template is refused with the reason', () => {
  assert.throws(() => readTemplateFile('nonsense'), /not valid JSON/);
  assert.throws(() => read({ views: {} }), /views section is empty/);
  assert.throws(() => read({ status: 'DRAFT' }), /status/);
  assert.throws(() => read({ templateCode: 'golden hour' }), /templateCode/);
  assert.throws(() => read({ templateType: 'PRINT' }), /templateType/);
  assert.throws(() => read({ schemaVersion: 'one' }), /schemaVersion/);
  assert.throws(() => read({ metadata: { audience: 'EVERYONE' } }), /audience/);
  assert.throws(() => read({ metadata: { templateVersion: '2' } }), /templateVersion/);
});

test('a saved template only takes a file with its code and type', () => {
  requireSameTemplate(read({}), { code: 'GOLDEN_HOUR', templateType: 'WEB' });
  assert.throws(() => requireSameTemplate(read({}), { code: 'LANTERN', templateType: 'WEB' }), /different template/);
  assert.throws(() => requireSameTemplate(read({}), { code: 'GOLDEN_HOUR', templateType: 'MOBILE' }), /different template/);
});

test('a new version takes a number no installed version of the template uses', () => {
  const published = { code: 'GOLDEN_HOUR', templateVersion: '1.0.0', status: 'PUBLISHED' };
  assert.equal(
    newVersionNumber(published, [published, { code: 'GOLDEN_HOUR', templateVersion: '1.0.1' }, { code: 'LANTERN', templateVersion: '1.0.2' }]),
    '1.0.2'
  );
});

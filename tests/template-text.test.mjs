import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  markedFields,
  markText,
  isPublishedTemplate,
  needsNewVersion,
  nextTemplateVersion,
  setText,
  textDraft,
  textFields,
} from '../lib/template-text.ts';

const content = {
  designTokens: { libraryLayout: 'mosaic' },
  applicationShell: {
    branding: { identitySource: 'TENANT_BRAND' },
    navigation: [{ label: 'Our story', route: '/pages/about' }],
    footer: { headline: 'A place to connect.' },
  },
  views: {
    tenantLanding: {
      hero: { title: 'Life together', eyebrow: '' },
      sections: [{ title: 'Participate', paragraphs: ['First', 'Second'], image: 'photo.jpg' }],
    },
    pages: { about: { title: 'Our story', actions: [{ label: 'Return home', route: '/' }] } },
  },
  metadata: { description: 'Not shown to visitors' },
};

const byName = (name) => textFields(content).find((field) => field.name === name);

test('lists the wording of pages, menu and footer, and nothing else', () => {
  assert.deepEqual(
    textFields(content).map((field) => field.value),
    ['Life together', '', 'Participate', 'First', 'Second', 'Our story', 'Return home', 'Our story', 'A place to connect.']
  );
});

test('names each field after where it appears', () => {
  assert.equal(byName('Top of page · Title').value, 'Life together');
  assert.equal(byName('Section 1 · Paragraph 2').value, 'Second');
  assert.equal(byName('Button 1 · Label').value, 'Return home');
  assert.equal(byName('Menu item 1 · Label').value, 'Our story');
  assert.equal(byName('Footer · Headline').value, 'A place to connect.');
});

test('limits headings and labels to lengths that fit the page', () => {
  assert.equal(byName('Top of page · Title').limit, 120);
  assert.equal(byName('Section 1 · Title').limit, 160);
  assert.equal(byName('Section 1 · Paragraph 1').limit, 3000);
  assert.equal(byName('Menu item 1 · Label').limit, 48);
});

test('changes one value and leaves the original alone', () => {
  const edited = setText(content, byName('Section 1 · Paragraph 2').path, 'Rewritten');

  assert.deepEqual(edited.views.tenantLanding.sections[0].paragraphs, ['First', 'Rewritten']);
  assert.deepEqual(content.views.tenantLanding.sections[0].paragraphs, ['First', 'Second']);
});

test('a tag identifies its field without changing the visible text', () => {
  const marked = markText(content);

  textFields(content).forEach((field, i) => {
    const tagged = textFields(marked)[i].value;
    assert.equal(tagged.replace(/[​‌⁣]/g, ''), field.value);
    assert.deepEqual(markedFields(tagged), field.value ? [i] : []);
  });
});

test('the field being edited stays tagged when it is emptied', () => {
  assert.deepEqual(markedFields(textFields(markText(content, 1))[1].value), [1]);
});

test('finds the next version number that is free', () => {
  assert.equal(nextTemplateVersion('1.0.0', []), '1.0.1');
  assert.equal(nextTemplateVersion('1.0.0', ['1.0.1', '1.0.2']), '1.0.3');
  assert.equal(nextTemplateVersion('2', []), '2.0.1');
});

const draft = { name: 'Beacon', code: 'BEACON', templateType: 'WEB', templateVersion: '1.0.0', status: 'DRAFT' };

test('editing a draft saves over it', () => {
  const saved = textDraft(draft, content, [draft], 'TENANT_CUSTOMIZED');

  assert.equal(saved.isNewVersion, false);
  assert.equal(saved.metadata.templateVersion, '1.0.0');
  assert.equal(saved.metadata.source, 'TENANT_CUSTOMIZED');
  assert.equal(saved.content.templateCode, 'BEACON');
});

test('editing a published template makes a new version and never the default', () => {
  const published = { ...draft, status: 'PUBLISHED', defaultTemplate: true };
  const saved = textDraft(published, content, [published, { code: 'BEACON', templateVersion: '1.0.1' }], 'X');

  assert.equal(saved.isNewVersion, true);
  assert.equal(saved.metadata.templateVersion, '1.0.2');
  assert.equal(saved.metadata.defaultTemplate, false);
});

test('archived and live templates count as published', () => {
  assert.equal(needsNewVersion({ status: 'ARCHIVED' }), true);
  assert.equal(needsNewVersion({ status: 'ACTIVE' }), true);
  assert.equal(needsNewVersion({ publishedAt: '2026-01-01T00:00:00Z' }), true);
  assert.equal(needsNewVersion({ status: 'DRAFT' }), false);
});

test('an unpublished template is a draft again although it keeps its publish date', () => {
  const unpublished = { status: 'DRAFT', publishedAt: '2026-01-01T00:00:00Z' };

  assert.equal(isPublishedTemplate(unpublished), false);
  assert.equal(needsNewVersion(unpublished), false);
  assert.equal(isPublishedTemplate({ status: 'PUBLISHED' }), true);
  assert.equal(isPublishedTemplate({ publishedAt: '2026-01-01T00:00:00Z' }), true);
});

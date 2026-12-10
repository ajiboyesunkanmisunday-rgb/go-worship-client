import assert from 'node:assert/strict';
import { test } from 'node:test';
import { templateDesign, templateText } from '../lib/api/template-design.ts';

test('reads the layout, colours, font and corners of a design', () => {
  const design = templateDesign({
    designTokens: {
      libraryLayout: 'platform-studio',
      libraryPalette: { primary: '#162c4d', accent: '#d9ac64' },
      typography: { fontFamilyPrimary: 'Georgia, serif' },
      borderRadius: '22px',
    },
  });

  assert.deepEqual(design, {
    layout: 'studio',
    primary: '#162c4d',
    accent: '#d9ac64',
    font: 'Georgia, serif',
    radius: '22px',
  });
});

test('ignores values that are not safe to put in a style', () => {
  const design = templateDesign({
    designTokens: {
      libraryLayout: 'unknown',
      libraryPalette: { primary: 'url(https://example.org/x.png)', accent: 'red' },
      typography: { fontFamilyPrimary: 'x; background: url(y)' },
      borderRadius: '100%',
    },
  });

  assert.deepEqual(design, {
    layout: 'classic',
    primary: undefined,
    accent: undefined,
    font: undefined,
    radius: undefined,
  });
});

test('fills the church name into platform or church wording', () => {
  const church = templateText(
    { views: { tenantLanding: { hero: { title: 'Welcome to {{tenantName}}' }, features: [{ title: 'Serve' }, {}] } } },
    'Grace Community Church',
    'church'
  );

  assert.equal(church.title, 'Welcome to Grace Community Church');
  assert.deepEqual(church.features, [{ title: 'Serve', description: '' }]);
  assert.deepEqual(templateText(undefined, 'x', 'church').features, []);
});

test('takes the wording written for whoever owns the site', () => {
  const content = {
    views: { platformLanding: { hero: { title: 'For platforms' } }, tenantLanding: { hero: { title: 'For churches' } } },
  };

  assert.equal(templateText(content, 'x', 'platform').title, 'For platforms');
  assert.equal(templateText(content, 'x', 'church').title, 'For churches');
});

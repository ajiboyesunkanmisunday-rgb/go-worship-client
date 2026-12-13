import test from 'node:test';
import assert from 'node:assert/strict';
import { contrast, savedColours, siteColourVars } from '../lib/site-colours.ts';
import { templateDesign, themeColours } from '../lib/api/template-design.ts';

const content = {
  designTokens: { libraryLayout: 'horizon', libraryPalette: { primary: '#111111', accent: '#222222' } },
  metadata: { siteColors: { primary: '#aa0000', heading: '#00aa00', text: 'red; }', band: '#abc', other: '#000000' } },
};

test('only plain hex colors of known places are read from a template', () => {
  assert.deepEqual(savedColours(content), { primary: '#aa0000', heading: '#00aa00' });
  assert.deepEqual(savedColours({}), {});
});

test('chosen colors become page variables, and unchosen places are left alone', () => {
  assert.deepEqual(siteColourVars(savedColours(content)), { '--site-heading': '#00aa00' });
});

test('a color chosen in the template comes before the brand and the template palette', () => {
  const brand = { secondaryColor: '#333333', accentColor: '#444444' };
  assert.deepEqual(themeColours(templateDesign(content), brand), { primary: '#aa0000', accent: '#444444' });
});

test('contrast runs from 1 for one color on itself to 21 for black on white', () => {
  assert.equal(contrast('#ffffff', '#ffffff'), 1);
  assert.equal(Math.round(contrast('#000000', '#ffffff')), 21);
});

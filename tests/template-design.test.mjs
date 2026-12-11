import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  brandColourVars,
  templateDesign,
  templatePageText,
  templateText,
  themeColours,
  landingContent,
} from '../lib/api/template-design.ts';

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

test('public pages use the landing page colors, never the application color', () => {
  const brand = { primaryColor: '#000000', secondaryColor: '#111111', accentColor: '#222222' };
  const designed = { layout: 'studio', primary: '#162c4d', accent: '#d9ac64' };

  assert.deepEqual(themeColours(designed, brand), { primary: '#111111', accent: '#222222' });
  assert.deepEqual(themeColours(designed, { primaryColor: '#000000' }), { primary: '#162c4d', accent: '#d9ac64' });
  assert.deepEqual(themeColours(undefined, undefined), { primary: '#263C87', accent: '#FAA320' });
});

test('the application uses its own color, never the landing page colors', () => {
  const vars = brandColourVars({ primaryColor: '#1a0a53', secondaryColor: '#111111', accentColor: '#222222' });

  assert.equal(vars['--brand-blue'], '#1a0a53');
  assert.equal(vars['--brand-navy'], 'color-mix(in srgb, #1a0a53 45%, black)');
  assert.ok(!JSON.stringify(vars).includes('#111111'));
  assert.ok(!JSON.stringify(vars).includes('#222222'));
});

test('keeps the stylesheet colours when the saved one is not a colour', () => {
  assert.deepEqual(brandColourVars({ primaryColor: 'red; background: url(x)' }), {});
  assert.deepEqual(brandColourVars(undefined), {});
});

test('reads everything a template puts on its home page', () => {
  const content = {
    views: {
      tenantLanding: {
        detailsTitle: 'Come curious.',
        actions: [{ label: 'Plan a visit', route: '/pages/visit' }],
        sections: [
          {
            title: 'Join {{tenantName}}',
            paragraphs: ['Everyone is welcome.'],
            cards: [{ title: 'Serve', description: 'Help out', label: 'More', route: '/pages/serve' }],
          },
          { paragraphs: ['A section without a title is left out.'] },
        ],
        faqTitle: 'Before you start',
        faqs: [{ question: 'When?', answer: 'Sundays.' }, { question: 'No answer' }],
        nextSteps: { title: 'Your next step', actions: [] },
      },
    },
  };
  const keepAll = (raw) => (Array.isArray(raw) ? raw.map(({ label, route }) => ({ label, route })) : []);
  const home = landingContent(content, 'Grace', 'church', keepAll);

  assert.equal(home.detailsTitle, 'Come curious.');
  assert.equal(home.actions[0].route, '/pages/visit');
  assert.equal(home.sections.length, 1);
  assert.equal(home.sections[0].title, 'Join Grace');
  assert.deepEqual(home.sections[0].cards[0].link, { label: 'More', route: '/pages/serve' });
  assert.deepEqual(home.faqs, [{ question: 'When?', answer: 'Sundays.' }]);
  assert.equal(home.nextSteps.title, 'Your next step');
});

test('a template with only a headline adds nothing below it', () => {
  const home = landingContent({}, 'Grace', 'church', () => []);
  assert.deepEqual([home.sections, home.faqs, home.actions, home.nextSteps], [[], [], [], undefined]);
});

test('keeps the buttons a template puts under a section', () => {
  const content = {
    views: {
      tenantLanding: {
        sections: [{ title: 'A conversation', actions: [{ label: 'Contact the team', route: '/pages/contact' }] }],
      },
    },
  };

  const { sections } = landingContent(content, 'Your church', 'church', (links) => links ?? []);

  assert.deepEqual(sections[0].actions, [{ label: 'Contact the team', route: '/pages/contact' }]);
});

test('a template can ask for the horizon layout', () => {
  assert.equal(templateDesign({ designTokens: { libraryLayout: 'horizon' } }).layout, 'horizon');
});

test('the pages of a template show the name in place of its placeholders', () => {
  const content = {
    views: {
      pages: {
        about: { title: 'About {{tenantName}}', paragraphs: ['{{tenantName}} gathers on Sundays.', ''] },
        untitled: { paragraphs: ['Left out.'] },
      },
    },
  };
  assert.deepEqual(templatePageText(content, 'QA Test Church'), [
    {
      slug: 'about',
      title: 'About QA Test Church',
      description: undefined,
      paragraphs: ['QA Test Church gathers on Sundays.'],
      actions: undefined,
    },
  ]);
});

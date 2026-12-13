import test from 'node:test';
import assert from 'node:assert/strict';
import { headingPages, pageHeading, savedWords, siteWords, wordEntries } from '../lib/site-text.ts';
import { textFields, textProblems, textLength, tidyWords, setText, markText, markedFields } from '../lib/template-text.ts';

const hero = { views: { tenantLanding: { hero: { title: 'Welcome home' } } } };
const keys = (content, audience, layout) => wordEntries(content, audience, layout).map((word) => word.key);

test('a page shows what the template saved, else the standard wording', () => {
  const say = siteWords(savedWords({ metadata: { siteText: { 'giving.label': 'Give to {{tenantName}}', 'events.title': '' } } }, 'Grace'), 'Grace');
  assert.equal(say('giving.label'), 'Give to Grace');
  assert.equal(say('events.title'), 'Upcoming Events');
  assert.equal(say('footer.headline'), 'Stay connected with Grace.');
});

test('the editor offers the words of this audience and layout that the template does not already word', () => {
  assert.ok(keys(hero, 'church', 'classic').includes('highlights.worshipTitle'));
  assert.ok(!keys(hero, 'church', 'classic').includes('intro.welcomeTitle'));
  assert.ok(!keys(hero, 'church', 'horizon').includes('highlights.worshipTitle'));
  assert.ok(keys(hero, 'church', 'horizon').includes('giving.eyebrow'));
  assert.ok(!keys(hero, 'platform', 'classic').includes('header.joinLabel'));
});

test('saved words are edited like any other wording, under the template metadata', () => {
  const words = wordEntries(hero, 'church', 'classic');
  const fields = textFields(hero, words);
  const index = fields.findIndex((field) => field.path.join('.') === 'metadata.siteText.giving.label');
  assert.equal(fields[index].value, 'Sign in to give');
  assert.equal(fields[index].limit, 48);
  assert.equal(fields[index].lines, 2);
  assert.deepEqual(markedFields(textFields(markText(hero, undefined, words), words)[index].value), [index]);
  const changed = setText(hero, fields[index].path, 'Give now');
  assert.equal(changed.metadata.siteText['giving.label'], 'Give now');
  assert.equal(hero.metadata, undefined);
});

test('words that only repeat the standard are not saved', () => {
  const words = wordEntries(hero, 'church', 'classic');
  const content = { metadata: { siteText: { 'giving.label': 'Sign in to give', 'events.title': '' } } };
  assert.deepEqual(tidyWords(content, words), { metadata: {} });
});

test('wording a later template names differently can still be edited, and settings cannot', () => {
  const content = { views: { tenantLanding: { strapline: 'Come as you are', route: '/visit', identitySource: 'BRAND' } } };
  assert.deepEqual(textFields(content).map((field) => field.value), ['Come as you are']);
});

test('characters are counted as the server counts them', () => {
  assert.equal(textLength('Amen 🙏'), 6);
});

test('a template can tighten a limit but not widen it', () => {
  const content = {
    views: { tenantLanding: { hero: { title: 'Welcome' }, faqTitle: 'Questions' } },
    metadata: {
      visualTextLimits: {
        '/views/tenantLanding/hero/title': { maxCharacters: 20, maxLines: 2 },
        '/views/tenantLanding/faqTitle': { maxCharacters: 999 },
      },
    },
  };
  assert.deepEqual(
    textFields(content).map(({ limit, lines }) => [limit, lines]),
    [[20, 2], [160, 6]]
  );
});

test('too long a text is refused when it was changed, or when the template declares the policy', () => {
  const content = { views: { tenantLanding: { actions: [{ label: 'x'.repeat(49) }] } } };
  assert.equal(textProblems(content, textFields(content), () => false).length, 0);
  assert.equal(textProblems(content, textFields(content), () => true).length, 1);
  const declared = { ...content, metadata: { visualTextPolicyVersion: 1 } };
  assert.equal(textProblems(declared, textFields(declared), () => false).length, 1);
});

test('a page banner shows the saved words, and the contact page asks each audience its own question', () => {
  assert.deepEqual(pageHeading('sermons', { 'page.sermons.title': 'Messages' }, false), {
    eyebrow: 'Watch and listen',
    title: 'Messages',
    description: 'Messages to return to, share and carry into your week.',
  });
  assert.equal(pageHeading('terms', undefined, false).description, undefined);
  assert.match(pageHeading('contact', undefined, false).description, /prayer/);
  assert.match(pageHeading('contact', undefined, true).description, /get back to you/);
  assert.ok(headingPages('church').includes('sermons') && !headingPages('platform').includes('sermons'));
  assert.ok(keys(hero, 'platform', 'studio').includes('page.plans.title'));
  assert.ok(!keys(hero, 'church', 'horizon').includes('page.contact.platformText'));
});

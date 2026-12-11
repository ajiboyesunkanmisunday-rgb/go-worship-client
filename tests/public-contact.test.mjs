import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { socialToText, textToSocial } from '../lib/social-links.ts';

test('social links round-trip between the text box and the saved form', () => {
  const links = textToSocial('Facebook=https://facebook.com/a?b=c\n\n X = https://x.com/a ');
  assert.deepEqual(links, { Facebook: 'https://facebook.com/a?b=c', X: 'https://x.com/a' });
  assert.deepEqual(textToSocial(socialToText(links)), links);
  assert.equal(socialToText(undefined), '');
});

test('a social link without a label is refused', () => {
  assert.throws(() => textToSocial('https://x.com/a'), /Label=https:\/\/address/);
});

test('church and platform admins both get the website enquiry switch', () => {
  assert.match(readFileSync('components/shared/public-contact-form.tsx', 'utf8'), /enquiriesEnabled: e\.target\.checked/);
  for (const portal of ['ministry', 'system']) {
    assert.match(readFileSync(`app/${portal}/(portal)/branding/page.tsx`, 'utf8'), /<PublicContactForm \/>/, portal);
  }
});

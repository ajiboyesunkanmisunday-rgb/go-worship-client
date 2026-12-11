import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { headerLinks } from '../lib/header-links.ts';

const read = (path) => readFileSync(path, 'utf8');

test('the phone menu offers the site links, leaving sign-in to its button', () => {
  const links = headerLinks([
    { route: '/', label: 'Home' },
    { route: '/sermons', label: 'Messages & sermons' },
    { route: '/register-member', label: 'Register' },
    { route: '/login', label: 'Sign in' },
  ]);
  assert.deepEqual(links.map((link) => link.href), ['/sermons', '/auth/signup', '/contact']);
});

test('every public header has a menu for phones', () => {
  for (const header of ['public-nav', 'system-landing-page', 'church-landing-page']) {
    assert.match(read(`components/landing/${header}.tsx`), /<PhoneMenu/, header);
  }
});

test('a sign-in notice sits above the form, not beside it', () => {
  assert.match(read('components/auth/auth-shell.tsx'), /flex w-full flex-col items-center justify-center px-6 py-12/);
});

test('a hidden column label cannot stretch a page sideways', () => {
  for (const table of ['financial-history', 'contribution-history']) {
    assert.match(read(`components/shared/${table}.tsx`), /relative overflow-x-auto/, table);
  }
});

test('fields are large enough that iOS does not zoom in on them', () => {
  assert.match(read('app/globals.css'), /@media \(max-width: 767px\)[\s\S]*textarea \{\s*font-size: 16px;/);
});

test('a two-factor method and its buttons wrap on a narrow screen', () => {
  assert.match(read('components/shared/mfa-manager.tsx'), /'flex flex-wrap items-center gap-3 rounded-\[12px\] border p-4/);
});

test('two-column forms give their phone column a width limit', () => {
  for (const page of ['checkout-links', 'visitor-follow-ups', 'notification-campaigns']) {
    const source = read(`app/ministry/(portal)/${page}/page.tsx`);
    assert.match(source, /<(form|fieldset)[^\n]*grid-cols-1 [^\n]*md:grid-cols-2/, page);
  }
});

test('a long profile value wraps inside its column', () => {
  assert.match(read('components/profile/profile-info-item.tsx'), /w-full break-words/);
});

test('the notifications heading and its switch wrap on a narrow screen', () => {
  assert.match(read('app/dashboard/notifications/page.tsx'), /"flex flex-wrap items-start justify-between gap-4"/);
});

test('a message box can shrink so its send button stays on screen', () => {
  for (const file of [
    'components/shared/messages-screen.tsx',
    'components/shared/floating-chat-dock.tsx',
    'app/system/(portal)/live-chat/page.tsx',
  ]) {
    assert.doesNotMatch(read(file), /className="flex-1 rounded-full border/, file);
  }
});

test('settings keep payment buttons and long values inside a narrow screen', () => {
  const settings = read('components/ministry/settings-content.tsx');
  assert.match(settings, /Merchant Account<\/h3>\s*<div className="flex flex-wrap gap-2">/);
  assert.match(settings, /min-w-0 break-all text-right font-medium/);
});

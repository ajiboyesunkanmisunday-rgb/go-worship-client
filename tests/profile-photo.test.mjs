import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { initialsOf, PHOTO_MAX_BYTES, photoProblem } from '../lib/profile-photo.ts';

test('a photo in a common image format under the size limit is accepted', () => {
  for (const type of ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'IMAGE/PNG']) {
    assert.equal(photoProblem({ type, size: 200_000 }), null, type);
  }
  assert.equal(photoProblem({ type: 'image/png', size: PHOTO_MAX_BYTES }), null);
});

test('a file that is not a supported image is refused with the formats to use', () => {
  const message = photoProblem({ type: 'application/pdf', size: 1000 });
  assert.match(message, /JPG, PNG, WebP or GIF/);
  assert.doesNotMatch(message, /5 MB/);
  assert.ok(photoProblem({ type: '', size: 1000 }));
  assert.ok(photoProblem({ type: 'image/svg+xml', size: 1000 }));
});

test('a photo over 5 MB or an empty file is refused', () => {
  assert.match(photoProblem({ type: 'image/jpeg', size: PHOTO_MAX_BYTES + 1 }), /5 MB/);
  assert.match(photoProblem({ type: 'image/jpeg', size: 0 }), /empty/);
});

test('initials come from the first two words of the name', () => {
  assert.equal(initialsOf('Super System Administrator'), 'SS');
  assert.equal(initialsOf('  ada  okafor '), 'AO');
  assert.equal(initialsOf('Madonna'), 'M');
  assert.equal(initialsOf(''), '');
});

test('the Profile link of each admin menu opens the profile page, not a settings page', () => {
  const system = readFileSync(new URL('../components/system/portal-shell.tsx', import.meta.url), 'utf8');
  const church = readFileSync(new URL('../components/ministry/portal-shell.tsx', import.meta.url), 'utf8');
  assert.match(system, /profileHref="\/system\/profile"/);
  assert.match(church, /staff \? '\/ministry\/my-account' : '\/ministry\/profile'/);
});

test('saving a photo tells the open account menu so its picture changes', () => {
  const hook = readFileSync(new URL('../components/profile/use-profile-photo.ts', import.meta.url), 'utf8');
  const menu = readFileSync(new URL('../components/shared/admin-profile-menu.tsx', import.meta.url), 'utf8');
  assert.match(hook, /announceProfilePhoto\(url\)/);
  assert.match(menu, /onProfilePhoto\(setPhotoUrl\)/);
});

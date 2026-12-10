import assert from 'node:assert/strict';
import { test } from 'node:test';
import { existsSync, readFileSync } from 'node:fs';

const read = (path) => readFileSync(path, 'utf8');

test("a church's member sign-in offers a guest visit", () => {
  assert.match(
    read('components/auth/sign-in-form.tsx'),
    /portalKind === 'member' && context\?\.contextType === 'TENANT' && \([\s\S]{0,200}href="\/auth\/guest"/,
  );
});

test('every place offered to a guest is a public page', () => {
  const page = read('app/auth/guest/page.tsx');
  for (const place of ['sermons', 'live', 'events', 'contact']) {
    assert.ok(page.includes(`href: '/${place}'`), place);
    assert.ok(existsSync(`app/${place}/page.tsx`), place);
  }
});

test('a guest visit never creates a record that would block signing up later', () => {
  assert.equal(existsSync('app/bff/auth/guest'), false);
  assert.doesNotMatch(read('lib/api/auth.ts'), /guest\/otp/);
});

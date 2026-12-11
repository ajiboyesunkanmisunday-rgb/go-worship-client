import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const source = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');

test('sign-in and password recovery never ask for the church web address', () => {
  for (const file of ['components/auth/sign-in-form.tsx', 'app/auth/forgot-password/page.tsx']) {
    assert.doesNotMatch(source(file), /name="church"/, file);
  }
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const content = readFileSync('app/first-login/first-login-content.tsx', 'utf8');
const page = readFileSync('app/first-login/page.tsx', 'utf8');

test('the invitation link holds its action behind a button', () => {
  assert.match(content, /onClick=\{handleContinue\}/);
  assert.match(content, /Continue activation/);
  assert.doesNotMatch(content.split('handleContinue')[0], /consumeFirstLoginToken\(/);
});

test('a spent link sends the person to the sign-in page of the address they are on', () => {
  assert.match(page, /isSystemOwnerFrontendHost\(host\) \? '\/system\/login' : '\/auth\/login'/);
  assert.match(content, /\$\{loginPath\}\?firstLogin=1/);
  assert.match(content, /<LinkSpent loginPath=\{loginPath\} reason=\{error\} \/>/);
});

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { isActionNotApplied, isWrongCode } from '../lib/api/wrong-code.ts';

test('a mistyped code is told apart from a change that failed', () => {
  assert.equal(isWrongCode(400, { message: 'Invalid TOTP code' }), true);
  assert.equal(isWrongCode(400, { message: 'Invalid OTP code' }), true);
  assert.equal(isWrongCode(400, { message: 'Template code already exists' }), false);
  assert.equal(isWrongCode(400, null), false);
  assert.equal(isWrongCode(500, { message: 'Invalid OTP code' }), false);
});

test('the verification box checks for it before reporting a failed change', () => {
  const dialog = readFileSync('components/shared/step-up-mfa-dialog.tsx', 'utf8');
  assert.ok(dialog.indexOf('isWrongCode(e.status') > 0);
  assert.ok(dialog.indexOf('isWrongCode(e.status') < dialog.indexOf('Your code was accepted'));
});

test('the name of a held action is not shown as the reason a change failed', () => {
  assert.equal(isActionNotApplied('Failed to execute action: TENANT_CUSTOM_DOMAIN_PREPARE'), true);
  assert.equal(isActionNotApplied('The requested custom domain is already assigned or reserved.'), false);
  assert.equal(isActionNotApplied(''), false);
  const dialog = readFileSync('components/shared/step-up-mfa-dialog.tsx', 'utf8');
  assert.match(dialog, /isActionNotApplied\(msg\)/);
});

test('a rejected code shows the server\'s own message and can be retried; only a held change that fails to apply ends the attempt', () => {
  const dialog = readFileSync(new URL('../components/shared/step-up-mfa-dialog.tsx', import.meta.url), 'utf8');
  const branch = dialog.slice(dialog.indexOf('e.status === 400'), dialog.indexOf('e.status >= 500'));
  assert.match(branch, /The code was not accepted: \$\{msg\}/);
  assert.ok(branch.indexOf('isActionNotApplied(msg)') < branch.indexOf('The code was not accepted'));
  assert.equal((branch.match(/setSessionSpent\(true\)/g) ?? []).length, 1);
});

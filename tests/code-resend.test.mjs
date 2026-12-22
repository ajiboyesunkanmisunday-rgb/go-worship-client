import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const form = readFileSync(new URL('../components/auth/otp-form.tsx', import.meta.url), 'utf8');
const enroll = readFileSync(new URL('../app/auth/mfa-enroll/page.tsx', import.meta.url), 'utf8');
const login = readFileSync(new URL('../app/auth/verify-otp/page.tsx', import.meta.url), 'utf8');

test('the code form shows a resend button only when it can send a new code', () => {
  assert.match(form, /\{handleResend && \(/);
  assert.match(form, /onResend\?\(\): void \| Promise<void>/);
});

test('setting up the email code can send a new code and keeps the new token', () => {
  assert.match(enroll, /onResend=\{chosen === 'OTP_EMAIL' \? handleResendEmail : undefined\}/);
  assert.match(enroll, /beginMfaEnrollment\(\{ method: 'OTP_EMAIL' \}\)[\s\S]{0,120}setEmailTokenId/);
});

test('signing in with an email or text code sends the new code through the begin request without leaving the screen', () => {
  assert.match(login, /\? \(\) => resend\(selectedMethod\)/);
  const resend = login.slice(login.indexOf('const resend = useCallback'), login.indexOf('// Only the selected method'));
  assert.match(resend, /beginLoginMfa\(\{ mfaSessionId, method \}\)/);
  assert.doesNotMatch(resend, /setPhase/);
});

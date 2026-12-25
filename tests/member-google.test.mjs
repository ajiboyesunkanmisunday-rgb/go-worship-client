import assert from 'node:assert/strict';
import { test } from 'node:test';
import { googleOffered } from '../lib/member-google.ts';
import { nextStepAfterSignIn } from '../lib/sign-in-next-step.ts';
import { pathWithQuery } from '../lib/login-redirect.ts';

const options = { mfaBasePath: '/auth', nextPath: null, rememberMe: false, redirectTo: '/dashboard' };

test('Google is offered on a church address with a client ID, unless the church turns it off', () => {
  assert.equal(googleOffered({ contextType: 'TENANT' }, 'client-id'), true);
  assert.equal(googleOffered({ contextType: 'TENANT', authentication: { customerGoogleLogin: false } }, 'client-id'), false);
  assert.equal(googleOffered({ contextType: 'TENANT' }, ''), false);
  assert.equal(googleOffered({ contextType: 'SYSTEM_OWNER' }, 'client-id'), false);
  assert.equal(googleOffered(null, 'client-id'), false);
});

test('a signed-in person goes to the portal their roles belong to', () => {
  assert.deepEqual(nextStepAfterSignIn({ roles: ['TENANT_ADMIN'] }, options), { kind: 'go', href: '/ministry' });
  assert.deepEqual(nextStepAfterSignIn({ roles: ['CUSTOMER'] }, options), { kind: 'go', href: '/dashboard' });
  assert.deepEqual(nextStepAfterSignIn({ roles: ['CUSTOMER'] }, { ...options, nextPath: '/dashboard/giving' }), { kind: 'go', href: '/dashboard/giving' });
  assert.deepEqual(nextStepAfterSignIn({}, options), { kind: 'go', href: '/dashboard' });
});

test('a code or an activation notice comes before the portal', () => {
  const code = nextStepAfterSignIn({ mfaRequired: true, mfaSessionId: 's1', allowedMethods: ['TOTP', 'OTP_EMAIL'], primaryFactor: 'TOTP' }, { ...options, rememberMe: true });
  assert.equal(code.kind, 'go');
  assert.match(code.href, /^\/auth\/verify-otp\?mfa=s1&methods=TOTP%2COTP_EMAIL&primary=TOTP&remember=1$/);
  const enrol = nextStepAfterSignIn({ mfaEnrollmentRequired: true, mfaSessionId: 's2' }, { ...options, mfaBasePath: '/ministry' });
  assert.match(enrol.href, /^\/ministry\/mfa-enroll\?enroll=1&mfa=s2$/);
  assert.equal(nextStepAfterSignIn({ activationRequired: true }, options).kind, 'message');
});

test('a page that does not admit the account ends its session', () => {
  const step = nextStepAfterSignIn({ roles: ['SYSTEM_ADMIN'] }, { ...options, portalKind: 'member' });
  assert.equal(step.kind, 'denied');
});

test('a redirect keeps the query string', () => {
  assert.equal(pathWithQuery('/auth/login', { next: '/ministry/dashboard', firstLogin: '1' }), '/auth/login?next=%2Fministry%2Fdashboard&firstLogin=1');
  assert.equal(pathWithQuery('/auth/login', { tag: ['a', 'b'] }), '/auth/login?tag=a&tag=b');
  assert.equal(pathWithQuery('/auth/login', {}), '/auth/login');
});

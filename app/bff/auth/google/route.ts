import { randomBytes } from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { setSessionCookies, upstreamFetch, readJson, UPSTREAM } from '@/lib/api/server';
import { findVisitedChurch, keepSignInChurch } from '@/lib/api/church-sign-in';
import { tenantHeaders } from '@/lib/api/tenant-headers';
import { captchaSettingFor } from '@/lib/api/church-captcha';
import { isStaffOnlyAccount } from '@/lib/portal';

/**
 * Google sign-in BFF route.
 *
 * Accepts { idToken, captchaToken, rememberMe } from the browser's Google
 * button, forwards to POST /auth/google with the church's headers, and sets
 * httpOnly session cookies on success. The API decides from the account's roles
 * whether Google may be used; administrators and staff are refused, and this
 * route also drops a session that comes back for a staff-only account.
 *
 *   POST /api/v1/auth/google {idToken, timestamp, nonce, rememberMe}
 * It needs to be told which church, so it works on a church's own address only.
 */

const MEMBERS_ONLY =
  'Google sign-in is for church members. Church administrators and staff sign in with their email and password.';

const hex16 = () => randomBytes(16).toString('hex');

export async function POST(req: NextRequest) {
  const incoming = await readJson(
    new Response(await req.text(), {
      headers: { 'content-type': 'application/json' },
    })
  );

  const { idToken, captchaToken, rememberMe } = incoming ?? {};

  if (!idToken) {
    return NextResponse.json(
      { message: 'Google credential is required' },
      { status: 400 }
    );
  }
  const unavailable = () =>
    NextResponse.json({ message: 'Service temporarily unavailable. Please try again.' }, { status: 503 });
  let church;
  try {
    church = await findVisitedChurch(req);
  } catch {
    return unavailable();
  }
  if (!church) {
    return NextResponse.json(
      { message: 'Google sign-in is for church members, on their church’s own web address.' },
      { status: 403 }
    );
  }

  if (!captchaToken && (await captchaSettingFor(church.domain)).required) {
    return NextResponse.json(
      { message: 'Please complete the security check.' },
      { status: 400 }
    );
  }

  const timestamp = Date.now();
  const nonce = hex16();

  let upstream: Response;
  try {
    upstream = await upstreamFetch(
      '/auth/google',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          ...(captchaToken && {
            'X-Captcha-Token': captchaToken,
            'X-Captcha-Action': 'google_login',
            'X-Captcha-Ts': String(timestamp),
            'X-Captcha-Nonce': nonce,
          }),
          'X-Correlation-Id': hex16(),
          'X-Forwarded-Host': church.domain,
          // Names the church so the API applies its own security-check setting.
          'X-Tenant-Domain': church.domain,
          ...tenantHeaders(church.tenantId, '/api/v1/auth/google'),
        },
        body: JSON.stringify({ idToken, timestamp, nonce, rememberMe: !!rememberMe }),
      },
      UPSTREAM
    );
  } catch {
    return unavailable();
  }

  const data = await readJson(upstream);

  if (!upstream.ok) {
    return NextResponse.json(
      {
        message:
          data?.message ??
          (upstream.status === 401 || upstream.status === 403 ? MEMBERS_ONLY : 'Google sign-in failed'),
        code: data?.code ?? null,
      },
      { status: upstream.status }
    );
  }

  const nextAction: string =
    data?.nextAction ??
    (data?.code === 'ACCOUNT_ACTIVATION_REQUIRED'
      ? 'ACCOUNT_ACTIVATION_REQUIRED'
      : 'NONE');

  const accessToken = data?.accessToken;

  if (nextAction === 'ACCOUNT_ACTIVATION_REQUIRED') {
    return NextResponse.json({
      nextAction: 'ACCOUNT_ACTIVATION_REQUIRED',
      activationRequired: true,
      message: data?.message ?? 'Your account requires activation. Check your email.',
    });
  }

  if (nextAction === 'MFA_ENROLLMENT_REQUIRED') {
    return keepSignInChurch(NextResponse.json({
      nextAction: 'MFA_ENROLLMENT_REQUIRED',
      mfaEnrollmentRequired: true,
      mfaSessionId: data?.mfaSessionId ?? null,
      eligibleMethods: data?.eligibleMethods ?? data?.availableFactors ?? [],
      message: data?.message ?? 'You must set up two-factor authentication before continuing.',
    }), church.tenantId);
  }

  if (nextAction === 'MFA_REQUIRED' || !accessToken) {
    const allowedMethods: string[] =
      data?.availableFactors ??
      data?.allowedMethods ??
      data?.eligibleMethods ??
      data?.methods ??
      [];
    const primaryFactor: string | null =
      data?.primaryFactor ?? data?.preferredMethod ?? null;

    return keepSignInChurch(NextResponse.json({
      nextAction: 'MFA_REQUIRED',
      mfaRequired: true,
      mfaSessionId: data?.mfaSessionId ?? null,
      allowedMethods,
      primaryFactor,
    }), church.tenantId);
  }

  const roles: string[] = data?.claims?.roles ?? [];
  if (isStaffOnlyAccount(roles)) {
    return NextResponse.json({ message: MEMBERS_ONLY, code: 'GOOGLE_NOT_FOR_STAFF' }, { status: 403 });
  }

  const res = NextResponse.json({
    ok: true,
    nextAction: 'NONE',
    userType: data?.claims?.userType ?? null,
    roles,
    authLevel: data?.authLevel ?? null,
    mfa: data?.mfa ?? null,
  });
  setSessionCookies(res, accessToken, data?.refreshToken);
  return keepSignInChurch(res, null);
}

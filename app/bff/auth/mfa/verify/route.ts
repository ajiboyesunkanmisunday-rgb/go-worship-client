import { NextRequest, NextResponse } from 'next/server';
import {
  readJson,
  resolveUpstreamFromHeaders,
  setSessionCookies,
  UPSTREAM,
  upstreamFetch,
} from '@/lib/api/server';
import { keepSignInChurch, readDomainSetup, readSignInChurch } from '@/lib/api/church-sign-in';
import { refusedOnPlatform } from '@/lib/api/platform-sign-in';
import { rememberChurchAdmin } from '@/lib/api/known-church';
import { PLATFORM_SIGN_IN_REFUSAL } from '@/lib/church-access';

/**
 * Login-MFA: verify the submitted code and complete the login.
 *
 * No session exists yet — no Authorization header, no captcha.
 * The mfaSessionId from the login response is the credential.
 *
 * TN-028 OTP_EMAIL verify: {mfaSessionId, method, tokenId, code}
 * TN-030 TOTP verify:      {mfaSessionId, method, code}  (no tokenId)
 * Passkey:                 {mfaSessionId, method, passkeyJson}
 * Push:                    {mfaSessionId, method, challengeId}
 *
 * On success the upstream returns access + refresh tokens, which this
 * route stores in httpOnly cookies (same as the normal login route).
 */
export async function POST(req: NextRequest) {
  const body = await readJson(
    new Response(await req.text(), {
      headers: { 'content-type': 'application/json' },
    })
  );

  const { mfaSessionId, method, code, tokenId, passkeyJson, challengeId, rememberMe } = body ?? {};
  const proof = method === 'PASSKEY' ? passkeyJson : method === 'PUSH_FCM' ? challengeId : code;
  if (!mfaSessionId || !method || !proof) {
    return NextResponse.json({ message: 'The verification is incomplete.' }, { status: 400 });
  }

  const payload: Record<string, unknown> = { mfaSessionId, method };
  if (code) payload.code = code;
  if (passkeyJson) payload.passkeyJson = passkeyJson;
  if (challengeId) payload.challengeId = challengeId;
  // OTP_EMAIL and OTP_SMS need the tokenId from the begin response.
  // TOTP does NOT send tokenId (TN-030).
  if (tokenId && method !== 'TOTP') {
    payload.tokenId = tokenId;
  }

  const church = readSignInChurch(req);
  const upstreamBase = church ? UPSTREAM : await resolveUpstreamFromHeaders(req.headers);

  const mfaHeaders: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  };
  if (church) mfaHeaders['X-Tenant-Id'] = church;
  const browserHost = (
    req.headers.get('x-forwarded-host') ?? req.headers.get('host') ?? ''
  ).split(':')[0].toLowerCase().trim();
  if (browserHost) mfaHeaders['X-Forwarded-Host'] = browserHost;

  let upstream: Response;
  try {
    upstream = await upstreamFetch(
      '/auth/mfa/verify',
      {
        method: 'POST',
        headers: mfaHeaders,
        body: JSON.stringify(payload),
      },
      upstreamBase
    );
  } catch {
    return NextResponse.json(
      { message: 'Service temporarily unavailable. Please try again.' },
      { status: 503 }
    );
  }

  const data = await readJson(upstream);

  if (!upstream.ok) {
    return NextResponse.json(
      { message: data?.message ?? 'Invalid code', code: data?.code },
      { status: upstream.status }
    );
  }

  const accessToken = data?.accessToken;
  if (!accessToken) {
    return NextResponse.json(
      { message: 'Unexpected response from server', code: 'NO_TOKEN' },
      { status: 502 }
    );
  }

  if (await refusedOnPlatform(req, accessToken, readDomainSetup(req))) {
    return keepSignInChurch(NextResponse.json(
      { message: PLATFORM_SIGN_IN_REFUSAL, code: 'CHURCH_ADDRESS_REQUIRED' },
      { status: 403 }
    ), null);
  }

  const res = NextResponse.json({
    ok: true,
    userType: data?.claims?.userType ?? null,
    roles: data?.claims?.roles ?? [],
    authLevel: data?.authLevel ?? null,
  });
  setSessionCookies(res, accessToken, data?.refreshToken, !!rememberMe);
  rememberChurchAdmin(req, res, data?.claims);
  return keepSignInChurch(res, null);
}

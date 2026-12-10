import { createHmac, randomBytes } from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import {
  readJson,
  resolveUpstreamFromHeaders,
  setSessionCookies,
  upstreamFetch,
} from '@/lib/api/server';
import {
  churchSignInHeaders,
  keepChurchSignIn,
  startChurchSignIn,
  typedChurchDomain,
  type ChurchSignIn,
} from '@/lib/api/church-sign-in';

/**
 * Login BFF route.
 *
 * Mints captcha headers server-side (the HMAC secret never reaches the browser),
 * forwards credentials upstream, and stores the resulting tokens in httpOnly
 * cookies. The tokens are never returned to the browser.
 *
 * Login response shapes handled:
 *   200 with accessToken → success; set cookies, return role/mfa info
 *   200 without accessToken → MFA required; return mfaSessionId + method list
 *   428 (or 200 with code PASSWORD_CHANGE_REQUIRED) → first-login; return challengeToken
 *   4xx/5xx → forward the upstream error
 */

const LOGIN_PATH = '/api/v1/auth/login';

const hex16 = () => randomBytes(16).toString('hex');

export async function POST(req: NextRequest) {
  const incoming = await readJson(
    new Response(await req.text(), {
      headers: { 'content-type': 'application/json' },
    })
  );

  const { username, email, password, captchaToken, tenantId, rememberMe, church } = incoming ?? {};
  const identifier = username ?? email;

  if (!identifier || !password) {
    return NextResponse.json(
      { message: 'Email and password are required' },
      { status: 400 }
    );
  }
  if (!captchaToken) {
    return NextResponse.json(
      { message: 'Please complete the security check.' },
      { status: 400 }
    );
  }

  let churchSignIn: ChurchSignIn | null = null;
  if (church) {
    const domain = typedChurchDomain(church);
    try {
      churchSignIn = domain ? await startChurchSignIn(domain) : null;
    } catch {
      return NextResponse.json(
        { message: 'Service temporarily unavailable. Please try again in a moment.' },
        { status: 503 }
      );
    }
    if (!churchSignIn) {
      return NextResponse.json({ message: 'No church was found at that web address.' }, { status: 400 });
    }
  }

  const upstreamBase = resolveUpstreamFromHeaders(req.headers);

  // Captcha verification headers (separate ts/nonce from tenant signature).
  const captchaTs = Date.now();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    'X-Captcha-Token': captchaToken,
    'X-Captcha-Action': 'login',
    'X-Captcha-Ts': String(captchaTs),
    'X-Captcha-Nonce': hex16(),
    'X-Correlation-Id': hex16(),
    ...churchSignInHeaders(churchSignIn),
  };

  // The API rejects a request that names a tenant as well as a church context.
  const resolvedTenant = churchSignIn ? null : tenantId ?? process.env.API_TENANT_ID;
  if (resolvedTenant) headers['X-Tenant-Id'] = resolvedTenant;

  // Forward the browser's host as X-Forwarded-Host so the backend applies
  // the correct host-based routing (platform vs tenant, role assignment).
  // NGINX sets this when proxying browser → Next.js; we propagate it here
  // to api.go-worship.com so the backend sees the same host context it
  // would see if the login went through the NGINX → backend path directly.
  const browserHost = (
    req.headers.get('x-forwarded-host') ?? req.headers.get('host') ?? ''
  ).split(':')[0].toLowerCase().trim();
  if (browserHost) headers['X-Forwarded-Host'] = browserHost;

  // Tenant identity headers — own ts/nonce, canonical: tenantId|ts|nonce|METHOD|path
  const hmacSecret = process.env.LOGIN_HMAC_SECRET;
  if (hmacSecret && resolvedTenant) {
    const tenantTs = Date.now();
    const tenantNonce = hex16();
    const canonical = `${resolvedTenant}|${tenantTs}|${tenantNonce}|POST|${LOGIN_PATH}`;
    const sig = createHmac('sha256', hmacSecret).update(canonical, 'utf8').digest('base64');
    headers['X-Tenant-Id'] = resolvedTenant;
    headers['X-Tenant-Timestamp'] = String(tenantTs);
    headers['X-Tenant-Nonce'] = tenantNonce;
    headers['X-Tenant-Signature'] = sig;
  }

  let upstream: Response;
  try {
    upstream = await upstreamFetch(
      '/auth/login',
      {
        method: 'POST',
        headers,
        body: JSON.stringify({ username: identifier, password, rememberMe: !!rememberMe, timestamp: captchaTs, nonce: hex16() }),
      },
      upstreamBase
    );
  } catch {
    return NextResponse.json(
      { message: 'Service temporarily unavailable. Please try again in a moment.' },
      { status: 503 }
    );
  }

  const data = await readJson(upstream);

  // Normalise the nextAction field — backend may send it as `nextAction` or
  // encode the same intent as a status code / code field.
  const nextAction: string =
    data?.nextAction ??
    (upstream.status === 428 || data?.code === 'PASSWORD_CHANGE_REQUIRED'
      ? 'PASSWORD_CHANGE_REQUIRED'
      : data?.code === 'ACCOUNT_ACTIVATION_REQUIRED'
        ? 'ACCOUNT_ACTIVATION_REQUIRED'
        : 'NONE');

  // 428 / PASSWORD_CHANGE_REQUIRED → first login, must set a real password.
  if (nextAction === 'PASSWORD_CHANGE_REQUIRED') {
    return keepChurchSignIn(NextResponse.json({
      nextAction: 'PASSWORD_CHANGE_REQUIRED',
      passwordChangeRequired: true,
      challengeToken: data?.challengeToken ?? data?.token ?? null,
      expiresInSeconds: data?.expiresInSeconds ?? null,
      tenantId: data?.tenantId ?? null,
      username: data?.username ?? identifier,
      message: data?.message ?? 'You must change your password on first login.',
    }), churchSignIn);
  }

  if (!upstream.ok) {
    return NextResponse.json(
      {
        message: data?.message ?? 'Invalid email or password',
        code: data?.code,
        details: data?.details ?? null,
      },
      { status: upstream.status }
    );
  }

  const accessToken = data?.accessToken;

  // MFA_REQUIRED — login gated behind a second factor, no session yet.
  if (nextAction === 'MFA_REQUIRED' || !accessToken) {
    const allowedMethods: string[] =
      data?.availableFactors ??
      data?.allowedMethods ??
      data?.eligibleMethods ??
      data?.mfaMethods ??
      data?.methods ??
      [];
    const primaryFactor: string | null =
      data?.primaryFactor ?? data?.preferredMethod ?? null;

    return keepChurchSignIn(NextResponse.json({
      nextAction: 'MFA_REQUIRED',
      mfaRequired: true,
      mfaSessionId: data?.mfaSessionId ?? null,
      allowedMethods,
      primaryFactor,
    }), churchSignIn);
  }

  // MFA_ENROLLMENT_REQUIRED — account has no factor yet; must enroll first.
  if (nextAction === 'MFA_ENROLLMENT_REQUIRED') {
    return keepChurchSignIn(NextResponse.json({
      nextAction: 'MFA_ENROLLMENT_REQUIRED',
      mfaEnrollmentRequired: true,
      mfaSessionId: data?.mfaSessionId ?? null,
      eligibleMethods: data?.eligibleMethods ?? data?.availableFactors ?? [],
      message: data?.message ?? 'You must set up two-factor authentication before continuing.',
    }), churchSignIn);
  }

  // ACCOUNT_ACTIVATION_REQUIRED — account exists but is not yet activated.
  if (nextAction === 'ACCOUNT_ACTIVATION_REQUIRED') {
    return NextResponse.json({
      nextAction: 'ACCOUNT_ACTIVATION_REQUIRED',
      activationRequired: true,
      message: data?.message ?? 'Your account requires activation. Check your email.',
    });
  }

  // NONE / default — successful login, issue session.
  const res = NextResponse.json({
    ok: true,
    nextAction: 'NONE',
    userType: data?.claims?.userType ?? null,
    roles: data?.claims?.roles ?? [],
    authLevel: data?.authLevel ?? null,
    mfa: data?.mfa ?? null,
  });
  setSessionCookies(res, accessToken, data?.refreshToken, !!rememberMe);
  return keepChurchSignIn(res, null);
}

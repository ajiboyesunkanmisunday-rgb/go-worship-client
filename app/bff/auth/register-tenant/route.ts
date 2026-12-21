import { randomBytes } from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { findChurchTenantId } from '@/lib/api/church-sign-in';
import { rememberChurch } from '@/lib/api/known-church';
import { checkCaptcha } from '@/lib/captcha-check';
import { readJson, resolveUpstreamFromHeaders, upstreamFetch } from '@/lib/api/server';
import { webAddressHost } from '@/lib/web-address';

/**
 * Dedicated BFF route for church (tenant) self-registration.
 *
 * Why this route exists: the backend's captcha filter reads tokens from
 * X-Captcha-* HEADERS, not the request body. The generic /bff/gw proxy
 * forwards the body as-is, so captchaToken in body → captcha filter 403.
 * This route lifts captchaToken out of the body into the headers.
 *
 * Endpoint: POST /api/v1/public/tenants/register  (TN-001A/B)
 * Body (after stripping captchaToken):
 *   { tenant{name,shortName,slug,billingEmail,subDomain|customDomain,
 *            legalName,countryCode,currency},
 *     adminEmail, rawPassword, confirmPassword, displayName, phone }
 *
 * The API does not check the token on this endpoint, so this route does.
 *
 * This is a public endpoint — no Bearer token, no session cookies needed.
 * The upstream Origin header is set to satisfy the backend's Origin check
 * (same fix as the gw proxy for /public/* routes).
 */

const hex16 = () => randomBytes(16).toString('hex');

export async function POST(req: NextRequest) {
  const body = await readJson(
    new Response(await req.text(), {
      headers: { 'content-type': 'application/json' },
    })
  );

  const { captchaToken, ...registrationPayload } = body ?? {};

  if (!captchaToken) {
    return NextResponse.json(
      { message: 'Please complete the security check.' },
      { status: 400 }
    );
  }

  const verdict = await checkCaptcha(String(captchaToken), 'register', {
    secret: process.env.RECAPTCHA_SECRET_KEY,
    threshold: process.env.RECAPTCHA_THRESHOLD,
    production: process.env.NODE_ENV === 'production',
  });
  if (verdict === 'refused') {
    return NextResponse.json(
      { message: 'The security check did not pass. Reload the page and try again, or try another browser or network.' },
      { status: 403 }
    );
  }
  if (verdict === 'unavailable') {
    return NextResponse.json(
      { message: 'The security check is unavailable. Try again in a few minutes.' },
      { status: 503 }
    );
  }

  const upstreamBase = resolveUpstreamFromHeaders(req.headers);
  const timestamp = Date.now();
  const nonce = hex16();

  let upstream: Response;
  try {
    upstream = await upstreamFetch(
      '/public/tenants/register',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Origin: new URL(upstreamBase).origin,
          'X-Captcha-Token': captchaToken,
          'X-Captcha-Action': 'register',
          'X-Captcha-Ts': String(timestamp),
          'X-Captcha-Nonce': nonce,
          'X-Correlation-Id': hex16(),
        },
        body: JSON.stringify(registrationPayload),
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
      { message: data?.message ?? 'Registration failed', code: data?.code },
      { status: upstream.status }
    );
  }

  const res = NextResponse.json(data ?? { ok: true });
  // So the new administrator can sign in here without first visiting the church's address.
  const { tenant, adminEmail } = registrationPayload;
  const domain = tenant?.customDomain
    ? webAddressHost('custom', String(tenant.customDomain))
    : webAddressHost('subdomain', String(tenant?.subDomain ?? ''));
  try {
    const tenantId = domain ? await findChurchTenantId(domain) : null;
    if (tenantId) rememberChurch(req, res, [adminEmail], tenantId);
  } catch (error) {
    console.error('Could not look up the new church', error);
  }
  return res;
}

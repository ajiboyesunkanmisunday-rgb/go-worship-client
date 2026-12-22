import { randomBytes } from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { captchaSettingFor } from '@/lib/api/church-captcha';
import { findVisitedChurch } from '@/lib/api/church-sign-in';
import { churchForAccount } from '@/lib/api/known-church';
import { readJson, resolveUpstreamFromHeaders, UPSTREAM, upstreamFetch } from '@/lib/api/server';

const hex16 = () => randomBytes(16).toString('hex');

/** The API words its automated-visitor check for developers. */
const resetRefusal = (message: unknown) => {
  if (typeof message !== 'string') return 'Could not send the reset email. Try again.';
  return /captcha/i.test(message)
    ? 'The security check did not pass. Reload the page and try again, or try another browser or network.'
    : message;
};

export async function POST(req: NextRequest) {
  const body = await readJson(
    new Response(await req.text(), {
      headers: { 'content-type': 'application/json' },
    })
  );

  const { email, captchaToken, tenantId } = body ?? {};

  if (!email) {
    return NextResponse.json({ message: 'Email is required' }, { status: 400 });
  }
  let domain: string | null;
  try {
    domain = (await findVisitedChurch(req))?.domain ?? null;
  } catch {
    return NextResponse.json(
      { message: 'Service temporarily unavailable. Please try again.' },
      { status: 503 }
    );
  }

  if (!captchaToken && (await captchaSettingFor(domain)).required) {
    return NextResponse.json(
      { message: 'Please complete the security check.' },
      { status: 400 }
    );
  }

  const upstreamBase = domain ? UPSTREAM : await resolveUpstreamFromHeaders(req.headers);
  const timestamp = Date.now();
  const nonce = hex16();

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    'X-Correlation-Id': hex16(),
    ...(captchaToken && {
      'X-Captcha-Token': captchaToken,
      'X-Captcha-Action': 'forgot_password',
      'X-Captcha-Ts': String(timestamp),
      'X-Captcha-Nonce': nonce,
    }),
  };

  // The API only looks for the account in one church, or on the platform itself.
  const resolvedTenant =
    tenantId ?? (domain ? null : await churchForAccount(req, String(email))) ?? process.env.API_TENANT_ID;
  if (domain) headers['X-Tenant-Domain'] = domain;
  else if (resolvedTenant) headers['X-Tenant-Id'] = resolvedTenant;

  let upstream: Response;
  try {
    upstream = await upstreamFetch(
      '/auth/forgot-password',
      {
        method: 'POST',
        headers,
        body: JSON.stringify({ email }),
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
      { message: resetRefusal(data?.message), code: data?.code },
      { status: upstream.status }
    );
  }

  return NextResponse.json(data ?? { ok: true });
}

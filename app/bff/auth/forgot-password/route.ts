import { randomBytes } from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { findVisitedChurch, typedChurchDomain } from '@/lib/api/church-sign-in';
import { readJson, resolveUpstreamFromHeaders, UPSTREAM, upstreamFetch } from '@/lib/api/server';

const hex16 = () => randomBytes(16).toString('hex');

export async function POST(req: NextRequest) {
  const body = await readJson(
    new Response(await req.text(), {
      headers: { 'content-type': 'application/json' },
    })
  );

  const { email, captchaToken, tenantId, church } = body ?? {};

  if (!email) {
    return NextResponse.json({ message: 'Email is required' }, { status: 400 });
  }
  if (!captchaToken) {
    return NextResponse.json(
      { message: 'Please complete the security check.' },
      { status: 400 }
    );
  }

  let domain = church ? typedChurchDomain(church) : null;
  if (church && !domain) {
    return NextResponse.json(
      { message: 'Check the church web address and try again.' },
      { status: 400 }
    );
  }
  if (!church) {
    try {
      domain = (await findVisitedChurch(req))?.domain ?? null;
    } catch {
      return NextResponse.json(
        { message: 'Service temporarily unavailable. Please try again.' },
        { status: 503 }
      );
    }
  }

  const upstreamBase = domain ? UPSTREAM : resolveUpstreamFromHeaders(req.headers);
  const timestamp = Date.now();
  const nonce = hex16();

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    'X-Captcha-Token': captchaToken,
    'X-Captcha-Action': 'forgot_password',
    'X-Captcha-Ts': String(timestamp),
    'X-Captcha-Nonce': nonce,
    'X-Correlation-Id': hex16(),
  };

  // The API only looks for the account in one church, or on the platform itself.
  const resolvedTenant = tenantId ?? process.env.API_TENANT_ID;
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
    const message =
      data?.code === 'TENANT_DOMAIN_NOT_FOUND'
        ? 'No church was found at that web address.'
        : data?.message ?? 'Failed to send reset email';
    return NextResponse.json(
      { message, code: data?.code },
      { status: upstream.status }
    );
  }

  return NextResponse.json(data ?? { ok: true });
}

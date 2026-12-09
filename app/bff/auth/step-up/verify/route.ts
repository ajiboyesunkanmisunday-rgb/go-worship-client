import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';
import {
  ACCESS_COOKIE,
  readJson,
  resolveUpstreamFromHeaders,
  setSessionCookies,
  upstreamFetch,
} from '@/lib/api/server';

/**
 * Step-up MFA verify — commits a pending action after the user enters their
 * TOTP or OTP code.
 *
 * Uses the external NGINX path (upstreamFetch) rather than the gateway proxy
 * because the backend's step-up verify path is not reachable via the Docker-
 * internal address (UPSTREAM_DIRECT) used by the generic /bff/gw/* proxy.
 *
 * Request: { mfaSessionId, method, code, pendingActionId }
 * Response on success: { ok: true }
 * On failure: { message, code }
 */
export async function POST(req: NextRequest) {
  const jar = await cookies();
  const accessToken = jar.get(ACCESS_COOKIE)?.value;

  const body = await readJson(
    new Response(await req.text(), { headers: { 'content-type': 'application/json' } })
  );

  const { mfaSessionId, method, code, pendingActionId } = body ?? {};
  if (!mfaSessionId || !method || !code || !pendingActionId) {
    return NextResponse.json(
      { message: 'mfaSessionId, method, code, and pendingActionId are required' },
      { status: 400 }
    );
  }

  const upstreamBase = resolveUpstreamFromHeaders(req.headers);

  const reqHeaders: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  };
  if (accessToken) reqHeaders['Authorization'] = `Bearer ${accessToken}`;
  const browserHost = (
    req.headers.get('x-forwarded-host') ?? req.headers.get('host') ?? ''
  ).split(':')[0].toLowerCase().trim();
  if (browserHost) reqHeaders['X-Forwarded-Host'] = browserHost;

  let upstream: Response;
  try {
    upstream = await upstreamFetch(
      '/auth/mfa/verify',
      {
        method: 'POST',
        headers: reqHeaders,
        body: JSON.stringify({ mfaSessionId, method, code, pendingActionId }),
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
      { message: data?.message ?? 'Verification failed', code: data?.code },
      { status: upstream.status }
    );
  }

  const res = NextResponse.json({ ok: true });
  // If the backend issues a refreshed token with elevated auth level, persist it.
  const newAccess = data?.accessToken ?? data?.token;
  if (newAccess) {
    setSessionCookies(res, newAccess, data?.refreshToken);
  }
  return res;
}

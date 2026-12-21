import { randomUUID } from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { readJson, resolveUpstreamFromHeaders, setSessionCookies, upstreamFetch } from '@/lib/api/server';
import { refusedOnPlatform } from '@/lib/api/platform-sign-in';
import { rememberChurchAdmin } from '@/lib/api/known-church';
import { PLATFORM_SIGN_IN_REFUSAL } from '@/lib/church-access';

/**
 * Final step of the first-login flow: exchange the challenge token from the
 * 428 PASSWORD_CHANGE_REQUIRED response for a new password, which issues a
 * full session. Tokens go straight into httpOnly cookies as with normal login.
 *
 * The challenge token is short-lived (expiresInSeconds: 600 in the backend's
 * example), so an expired one needs the user to sign in again.
 */
export async function POST(req: NextRequest) {
  const body = (await readJson(
    new Response(await req.text(), {
      headers: { 'content-type': 'application/json' },
    })
  )) ?? {};

  const { challengeToken, newPassword, confirmPassword, tenantId } = body;

  if (!challengeToken || !newPassword || !confirmPassword) {
    return NextResponse.json(
      { message: 'Missing password details' },
      { status: 400 }
    );
  }
  if (newPassword !== confirmPassword) {
    return NextResponse.json(
      { message: 'Passwords do not match' },
      { status: 400 }
    );
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'X-Correlation-Id': randomUUID(),
  };
  // The backend's example sends the tenant explicitly on this call.
  if (tenantId) headers['X-Tenant-Id'] = tenantId;

  const upstreamBase = await resolveUpstreamFromHeaders(req.headers);
  let upstream: Response;
  try {
    upstream = await upstreamFetch('/auth/first-login/password/complete', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        challengeToken,
        newPassword,
        confirmPassword,
      }),
    }, upstreamBase);
  } catch {
    return NextResponse.json(
      { message: 'Service temporarily unavailable. Please try again.' },
      { status: 503 }
    );
  }

  const data = await readJson(upstream);

  if (!upstream.ok || data?.ok === false) {
    return NextResponse.json(
      {
        message: data?.message ?? 'Could not set your password.',
        code: data?.code ?? data?.error,
      },
      { status: upstream.ok ? 400 : upstream.status }
    );
  }

  const accessToken = data?.accessToken;
  if (!accessToken) {
    return NextResponse.json(
      { message: 'No session was returned. Please sign in.' },
      { status: 502 }
    );
  }

  // The new password is saved either way. A church administrator may finish the first sign-in here.
  if (await refusedOnPlatform(req, accessToken, true)) {
    return NextResponse.json({
      ok: true,
      churchAddressRequired: true,
      message: PLATFORM_SIGN_IN_REFUSAL,
    });
  }

  const res = NextResponse.json({
    ok: true,
    roles: data?.claims?.roles ?? [],
    userType: data?.claims?.roles?.[0] ?? null,
    // Drives subscription gating in the UI (blocked / minimal access / upsell).
    subscription: data?.subscription ?? null,
    mfa: data?.mfa ?? null,
  });
  setSessionCookies(res, accessToken, data?.refreshToken);
  rememberChurchAdmin(req, res, data?.claims);
  return res;
}

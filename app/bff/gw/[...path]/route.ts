import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';
import {
  ACCESS_COOKIE,
  API_PREFIX,
  REFRESH_COOKIE,
  SYSTEM_API_HOST,
  UPSTREAM,
  UPSTREAM_DIRECT,
  clearSessionCookies,
  readJson,
  resolveEffectiveUpstream,
  resolveUpstreamFromHeaders,
  setSessionCookies,
  upstreamFetch,
} from '@/lib/api/server';

/**
 * BFF proxy to the Go-Worship backend.
 *
 * Why this exists:
 *  1. CORS — the backend does not send Access-Control-Allow-* headers to
 *     cross-origin requests, so the browser cannot call it directly.
 *     Server-to-server calls are not subject to CORS.
 *  2. Token security — access/refresh tokens live in httpOnly cookies and are
 *     attached here; they're never readable from page JavaScript.
 *  3. Tenant routing — for authenticated requests the backend resolves the
 *     tenant from the JWT claims. X-Tenant-Domain is only set by the browser
 *     for specific public flows (central auth start) and forwarded as-is.
 */

const HOP_BY_HOP = new Set([
  'connection',
  'keep-alive',
  'transfer-encoding',
  'upgrade',
  'host',
  'content-length',
  // Strip these so the backend's CORS filter sees the upstream as same-origin,
  // not a cross-origin browser request (confirmed fix for 403 Invalid CORS on
  // authed writes through the proxy — 2026-08-27).
  'origin',
  'referer',
  // Strip x-forwarded-host set by NGINX on the frontend.
  // app.go-worship.com is a registered frontend domain for a specific tenant
  // (not the system-owner tenant). Forwarding it causes the backend to resolve
  // the wrong tenant and return TENANT_DOMAIN_NOT_FOUND when the SO admin JWT
  // tenant doesn't match. We set the correct X-Forwarded-Host explicitly below
  // for /system/* paths; other paths use only Host: api.go-worship.com.
  'x-forwarded-host',
]);

/** Trades the refresh cookie for a new token pair. Returns null on failure. */
async function refresh(refreshToken: string, upstreamBase: string) {
  try {
    const res = await upstreamFetch(
      '/auth/refresh',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      },
      upstreamBase
    );
    if (!res.ok) return null;
    const data = await readJson(res);
    const accessToken = data?.accessToken ?? data?.token;
    if (!accessToken) return null;
    return { accessToken, refreshToken: data?.refreshToken ?? refreshToken };
  } catch {
    return null;
  }
}

async function proxy(req: NextRequest, path: string[]) {
  const jar = await cookies();
  const search = req.nextUrl.search ?? '';

  // Capture the browser's host before HOP_BY_HOP stripping removes it.
  const browserHost = (req.headers.get('host') ?? '').split(':')[0].toLowerCase().trim();

  // Resolve the upstream base from the browser's host — Option A multi-tenant.
  const upstreamBase = resolveUpstreamFromHeaders(req.headers);
  // For non-public SO calls, use the direct backend URL so NGINX does not
  // overwrite X-Forwarded-Host (see UPSTREAM_DIRECT in lib/api/server.ts).
  const isPublic = path[0] === 'public';
  const effectiveUpstream = resolveEffectiveUpstream(upstreamBase, isPublic);
  const url = `${effectiveUpstream}${API_PREFIX}/${path.join('/')}${search}`;

  const inbound = new Headers();
  req.headers.forEach((v, k) => {
    if (!HOP_BY_HOP.has(k.toLowerCase())) inbound.set(k, v);
  });
  inbound.set('Accept', 'application/json');
  inbound.set('X-Requested-With', 'XMLHttpRequest');
  inbound.delete('cookie');

  // When calling the backend directly (bypassing NGINX), set the headers the
  // backend needs for tenant resolution. Without them the backend sees
  // go-worship-api:8585 as the host and returns TENANT_DOMAIN_NOT_FOUND.
  //
  // /system/* paths: the backend checks SYSTEM_OWNER_DOMAINS using
  // X-Forwarded-Host and X-Tenant-Id together.
  //
  // Other SO paths (e.g. /in-app/*): X-Forwarded-Host: api.go-worship.com is NOT
  // in the backend's frontend-domain registry for these endpoints; passing it
  // triggers TENANT_DOMAIN_NOT_FOUND. Set only Host + X-Tenant-Id so the backend
  // can resolve the system-owner tenant via the explicit tenant ID without a
  // domain lookup.
  if (!isPublic && effectiveUpstream === UPSTREAM_DIRECT && UPSTREAM_DIRECT !== UPSTREAM) {
    if (!inbound.has('host')) inbound.set('Host', SYSTEM_API_HOST);
    if (path[0] === 'system') {
      inbound.set('X-Forwarded-Host', SYSTEM_API_HOST);
    }
    if (process.env.API_TENANT_ID && !inbound.has('x-tenant-id')) {
      inbound.set('X-Tenant-Id', process.env.API_TENANT_ID);
    }
  }

  // /public/* endpoints require an Origin header — the backend's CORS filter
  // rejects requests without one. Setting the upstream's own origin satisfies
  // it as a same-origin request (no CORS risk). (2026-10-06 BFF fix.)
  if (isPublic) {
    try {
      inbound.set('Origin', new URL(upstreamBase).origin);
    } catch {
      inbound.set('Origin', UPSTREAM);
    }
  }

  const hasBody = !['GET', 'HEAD'].includes(req.method);
  // Multipart uploads contain binary data — arrayBuffer preserves it exactly.
  // Text-based payloads (JSON, form-urlencoded) are still read as text.
  const isMultipart = (req.headers.get('content-type') ?? '').startsWith('multipart/');
  const body = hasBody
    ? isMultipart
      ? await req.arrayBuffer()
      : await req.text()
    : undefined;

  const send = (token?: string) => {
    const headers = new Headers(inbound);
    if (token) headers.set('Authorization', `Bearer ${token}`);
    return fetch(url, {
      method: req.method,
      headers,
      body: body || undefined,
      redirect: 'manual',
      cache: 'no-store',
      signal: AbortSignal.timeout(29000),
    });
  };

  const refreshTok = jar.get(REFRESH_COOKIE)?.value;
  let renewed: { accessToken: string; refreshToken: string } | null = null;
  let upstream: Response;

  try {
    upstream = await send(jar.get(ACCESS_COOKIE)?.value);

    if (upstream.status === 401 && refreshTok) {
      renewed = await refresh(refreshTok, effectiveUpstream);
      if (renewed) upstream = await send(renewed.accessToken);
    }
  } catch (err) {
    return NextResponse.json(
      {
        message: 'Upstream API unreachable',
        detail: err instanceof Error ? err.message : String(err),
      },
      { status: 502 }
    );
  }

  const contentType = upstream.headers.get('content-type') ?? '';

  // SSE streams must be piped without buffering. upstream.text() would hang
  // until the AbortSignal fires (29 s) because SSE connections never terminate.
  if (contentType.startsWith('text/event-stream')) {
    const res = new NextResponse(upstream.body, {
      status: upstream.status,
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'X-Accel-Buffering': 'no',
      },
    });
    if (renewed) setSessionCookies(res, renewed.accessToken, renewed.refreshToken);
    return res;
  }

  const text = await upstream.text();

  // If still 401 after refresh attempt (or no refresh token was present),
  // check whether the backend sent IDLE_TIMEOUT so the client can surface the
  // right reason on the login page.
  if (upstream.status === 401) {
    let bodyCode: string | null = null;
    try {
      const parsed = JSON.parse(text);
      bodyCode = parsed?.code ?? null;
    } catch { /* ignore */ }

    const res = NextResponse.json(
      {
        message: bodyCode === 'IDLE_TIMEOUT'
          ? 'Session expired due to inactivity.'
          : 'Unauthorized',
        code: bodyCode ?? 'UNAUTHORIZED',
      },
      { status: 401 }
    );
    clearSessionCookies(res);
    return res;
  }

  const res = new NextResponse(text || null, {
    status: upstream.status,
    headers: {
      'Content-Type': contentType || 'application/json',
    },
  });

  if (renewed) {
    setSessionCookies(res, renewed.accessToken, renewed.refreshToken);
  }

  return res;
}

export async function GET(
  req: NextRequest,
  ctx: { params: Promise<{ path: string[] }> }
) {
  const { path } = await ctx.params;
  return proxy(req, path);
}
export const POST = GET;
export const PUT = GET;
export const PATCH = GET;
export const DELETE = GET;

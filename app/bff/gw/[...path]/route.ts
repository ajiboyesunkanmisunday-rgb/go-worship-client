import { request as httpNodeRequest, type IncomingMessage } from 'node:http';
import { Readable } from 'node:stream';
import { createGunzip, createInflate, createBrotliDecompress } from 'node:zlib';
import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';
import {
  ACCESS_COOKIE,
  API_PREFIX,
  CENTRAL_CTX_COOKIE,
  REFRESH_COOKIE,
  SYSTEM_API_HOST,
  UPSTREAM,
  UPSTREAM_DIRECT,
  buildSystemOwnerHmacHeaders,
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
  // Strip the NGINX-forwarded x-forwarded-host so we can re-set it explicitly
  // below with the original frontend host value (e.g. app.go-worship.com).
  // This prevents NGINX at api.go-worship.com from overwriting it with
  // api.go-worship.com, which the backend does not recognise as a system-owner
  // domain.
  'x-forwarded-host',
]);

/**
 * http.request-based fetch for UPSTREAM_DIRECT calls.
 *
 * Node.js v18+ global fetch() treats Host as a forbidden header (web-spec
 * compatibility) and silently overrides it with the URL hostname. When the
 * BFF calls http://go-worship-api:8585 that makes Host: go-worship-api:8585,
 * which the backend does not recognise, returning TENANT_DOMAIN_NOT_FOUND.
 * http.request() applies no such restriction, so Host: api.go-worship.com
 * reaches the backend and tenant context resolves correctly.
 */
function directHttpFetch(
  url: string,
  method: string,
  headers: Headers,
  body: string | ArrayBuffer | undefined,
): Promise<Response> {
  return new Promise((resolve, reject) => {
    const parsed = new URL(url);
    const reqHeaders: Record<string, string> = {};
    headers.forEach((v, k) => { reqHeaders[k] = v; });
    // http.request() does not auto-decompress responses. Disable content
    // negotiation so the backend sends plain text, avoiding gzip parse failures.
    reqHeaders['accept-encoding'] = 'identity';

    const req = httpNodeRequest(
      {
        hostname: parsed.hostname,
        port: Number(parsed.port) || 80,
        path: parsed.pathname + parsed.search,
        method,
        headers: reqHeaders,
      },
      (res: IncomingMessage) => {
        const encoding = (res.headers['content-encoding'] ?? '').toLowerCase();
        let bodyStream: NodeJS.ReadableStream = res;
        if (encoding === 'gzip' || encoding === 'x-gzip') {
          bodyStream = res.pipe(createGunzip());
        } else if (encoding === 'deflate') {
          bodyStream = res.pipe(createInflate());
        } else if (encoding === 'br') {
          bodyStream = res.pipe(createBrotliDecompress());
        }

        const respHeaders: Record<string, string> = {};
        for (const [k, v] of Object.entries(res.headers)) {
          if (v !== undefined && k !== 'content-encoding') {
            respHeaders[k] = Array.isArray(v) ? v.join(', ') : v;
          }
        }
        resolve(
          new Response(Readable.toWeb(bodyStream as Readable) as ReadableStream, {
            status: res.statusCode ?? 200,
            headers: respHeaders,
          }),
        );
      },
    );
    req.setTimeout(29000, () => req.destroy(new Error('Gateway timeout')));
    req.on('error', reject);
    if (body !== undefined) {
      req.write(typeof body === 'string' ? body : Buffer.from(body));
    }
    req.end();
  });
}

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

  // Resolve the upstream base from the browser's host — Option A multi-tenant.
  const upstreamBase = resolveUpstreamFromHeaders(req.headers);
  const isPublic = path[0] === 'public';
  const effectiveUpstream = resolveEffectiveUpstream(upstreamBase, isPublic);
  const url = `${effectiveUpstream}${API_PREFIX}/${path.join('/')}${search}`;

  // Read the original frontend host before building outbound headers. The backend
  // uses X-Forwarded-Host to resolve tenant/SO context, and the value must match
  // what the frontend's NGINX received (e.g. app.go-worship.com). When we bypass
  // the api.go-worship.com NGINX (via API_DIRECT_URL), we must supply this header
  // ourselves because nothing else will set it.
  const originalHost = (req.headers.get('x-forwarded-host') ?? req.headers.get('host') ?? '')
    .split(':')[0].toLowerCase().trim();

  const inbound = new Headers();
  req.headers.forEach((v, k) => {
    if (!HOP_BY_HOP.has(k.toLowerCase())) inbound.set(k, v);
  });
  // Preserve text/event-stream for SSE endpoints; default everything else to JSON.
  if (!(req.headers.get('accept') ?? '').includes('text/event-stream')) {
    inbound.set('Accept', 'application/json');
  }
  inbound.set('X-Requested-With', 'XMLHttpRequest');
  inbound.delete('cookie');

  // Always forward the original frontend host so the backend resolves the correct
  // tenant context regardless of which upstream path is used.
  if (originalHost) inbound.set('X-Forwarded-Host', originalHost);

  // When bypassing NGINX via UPSTREAM_DIRECT the Docker service hostname
  // (go-worship-api:8585) would be used as Host, which the backend rejects.
  // Supply an explicit Host that the backend recognises. Use SYSTEM_API_HOST
  // (api.go-worship.com) for system paths and fallback to originalHost for
  // tenant paths. The X-Central-Auth-Context header (set below) is the primary
  // mechanism for granting systemAdmin=true; this Host override ensures the
  // backend can at least resolve the system tenant.
  if (effectiveUpstream === UPSTREAM_DIRECT && UPSTREAM_DIRECT !== UPSTREAM) {
    inbound.set('Host', originalHost || SYSTEM_API_HOST);
    // The backend team's nginx forwards the site host as Host, X-Forwarded-Host and
    // X-Tenant-Domain, with the browser's same-origin Origin; system-owner
    // resolution relies on that combination.
    if (originalHost) {
      inbound.set('X-Tenant-Domain', originalHost);
      if (path.join('/').startsWith('system/')) inbound.set('Origin', `https://${originalHost}`);
    }
  }

  // System admin paths need a central-auth context so the backend resolves the
  // request as CENTRAL_API_SYSTEM_OWNER (systemAdmin=true) even after the JWT
  // filter has set hasTenant=true. The context reference is obtained after login
  // by calling /public/auth/central/workspace-context and stored in gw_ctx.
  //
  // When gw_ctx is unavailable (workspace-context unreachable), fall back to
  // HMAC signing — if TenantContextFilter checks SIGNED_SYSTEM_OWNER_OVERRIDE
  // before PRE_BOUND_CONTEXT (JWT), the signature grants systemAdmin=true for
  // branding and site-templates endpoints that require it.
  const pathStr = path.join('/');
  // A 401 from the step-up MFA endpoints is a failed verification: keep the
  // session cookies and skip the refresh-and-replay.
  const isMfaPath = pathStr.startsWith('auth/mfa/');
  if (pathStr.startsWith('system/')) {
    const ctxRef = jar.get(CENTRAL_CTX_COOKIE)?.value;
    if (ctxRef) {
      inbound.set('X-Central-Auth-Context', ctxRef);
    } else {
      // Fallback: HMAC-sign the upstream path so TenantContextFilter can resolve
      // SIGNED_SYSTEM_OWNER_OVERRIDE even when no contextReference is available.
      const apiPath = `${API_PREFIX}/${pathStr}${req.nextUrl.search ?? ''}`.split('?')[0];
      const hmacHeaders = buildSystemOwnerHmacHeaders(req.method, apiPath);
      for (const [k, v] of Object.entries(hmacHeaders)) inbound.set(k, v);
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

  const send = (token?: string): Promise<Response> => {
    const headers = new Headers(inbound);
    if (token) headers.set('Authorization', `Bearer ${token}`);

    // UPSTREAM_DIRECT bypasses NGINX by calling the Docker-network address
    // (http://go-worship-api:8585) directly. Node.js global fetch() treats Host
    // as a forbidden header and ignores our explicit Host: api.go-worship.com,
    // sending go-worship-api:8585 instead — an unregistered hostname that makes
    // the backend return TENANT_DOMAIN_NOT_FOUND. http.request() does not apply
    // the forbidden-header restriction, so the Host we set above reaches the server.
    if (effectiveUpstream === UPSTREAM_DIRECT && UPSTREAM_DIRECT !== UPSTREAM) {
      return directHttpFetch(url, req.method, headers, body);
    }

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

    if (upstream.status === 401 && refreshTok && !isMfaPath) {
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
  if (upstream.status === 401 && isMfaPath) {
    return new NextResponse(text || null, {
      status: 401,
      headers: { 'Content-Type': contentType || 'application/json' },
    });
  }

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

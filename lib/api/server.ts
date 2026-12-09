import { createHmac, randomBytes } from 'crypto';
import { NextResponse } from 'next/server';

/** Server-only helpers shared by the BFF route handlers. */

export const UPSTREAM = (
  process.env.API_UPSTREAM_URL ?? 'https://api.go-worship.com'
).replace(/\/$/, '');

/**
 * Internal direct URL for server-to-server calls.
 *
 * When the BFF calls UPSTREAM (https://api.go-worship.com), NGINX at that host
 * unconditionally sets X-Forwarded-Host: api.go-worship.com, overwriting the
 * browser's frontend host (e.g. www.go-worship.com). The Java backend then sees
 * api.go-worship.com, which is NOT in SYSTEM_OWNER_DOMAINS, and returns 403 on
 * system endpoints.
 *
 * Setting API_DIRECT_URL to the Docker-network address of the backend
 * (e.g. http://go-worship-api:8585) lets the BFF bypass NGINX entirely, so the
 * X-Forwarded-Host the BFF already forwards (www.go-worship.com) reaches the
 * backend unchanged and the system-owner check passes.
 *
 * Falls back to UPSTREAM when not configured (safe for local dev).
 */
export const UPSTREAM_DIRECT = (
  process.env.API_DIRECT_URL ?? UPSTREAM
).replace(/\/$/, '');

/** Platform API hostname — the Host header registered for the system tenant. */
export const SYSTEM_API_HOST = process.env.API_SYSTEM_HOST ?? 'api.go-worship.com';

/**
 * Returns the upstream URL to use for a backend call.
 *
 * When API_DIRECT_URL is configured (a Docker-network address such as
 * http://go-worship-api:8585), the BFF bypasses NGINX at api.go-worship.com.
 * NGINX unconditionally sets X-Forwarded-Host: api.go-worship.com, overwriting
 * the original frontend host. The backend then fails to recognise the system-
 * owner context and returns 403 on /system/* endpoints.
 *
 * Bypassing NGINX lets the BFF forward the correct X-Forwarded-Host (e.g.
 * app.go-worship.com) directly to the backend, restoring the right context.
 *
 * Public paths are still routed through UPSTREAM so the CORS Origin check that
 * the backend performs for unauthenticated requests keeps working.
 */
export function resolveEffectiveUpstream(
  upstreamBase: string,
  isPublicPath: boolean,
): string {
  if (!isPublicPath && UPSTREAM_DIRECT !== UPSTREAM) return UPSTREAM_DIRECT;
  return upstreamBase;
}

/** Frontend hostnames that map to the System-Owner (SO) context (comma-separated). */
const SO_FRONTEND_HOSTS = (
  process.env.SO_FRONTEND_HOSTS ?? 'app.go-worship.com,go-worship.com,www.go-worship.com,auth.go-worship.com'
)
  .split(',')
  .map((h) => h.trim().toLowerCase())
  .filter(Boolean);

export const API_PREFIX = '/api/v1';

export const ACCESS_COOKIE = 'gw_access';
export const REFRESH_COOKIE = 'gw_refresh';
// Central-auth context reference — sent as X-Central-Auth-Context on system admin paths.
export const CENTRAL_CTX_COOKIE = 'gw_ctx';

/**
 * Option A (2026-08-27 backend decision): each church uses its own host.
 *
 * - SO frontend hosts or localhost → canonical SO API (UPSTREAM)
 * - Any other host → that host itself serves the tenant API (backend resolves
 *   tenant from the Host header it receives)
 */
export function resolveUpstream(host: string): string {
  const h = (host || '').split(':')[0].toLowerCase().trim();
  if (!h || h === 'localhost' || h === '127.0.0.1' || h === '[::1]' || SO_FRONTEND_HOSTS.includes(h)) {
    return UPSTREAM;
  }
  return `https://${h}`;
}

/** Read the X-Forwarded-Host (or Host) header and resolve the upstream base URL. */
export function resolveUpstreamFromHeaders(
  headers: Headers | { get(name: string): string | null }
): string {
  const host =
    (headers.get('x-forwarded-host') ?? headers.get('host') ?? '').split(':')[0].toLowerCase().trim();
  return resolveUpstream(host);
}

/**
 * Fetch from the upstream API.
 *
 * @param path - API path relative to API_PREFIX (e.g. "/auth/login")
 * @param init - fetch init
 * @param upstreamBase - upstream origin; defaults to UPSTREAM (SO API).
 *   Pass `resolveUpstreamFromHeaders(req.headers)` when the host context matters.
 */
export function upstreamFetch(
  path: string,
  init: RequestInit = {},
  upstreamBase: string = UPSTREAM
) {
  const headers = new Headers(init.headers);
  headers.set('Accept', 'application/json');
  // When calling the backend directly (bypassing NGINX), the Host header
  // defaults to the Docker service hostname (go-worship-api:8585), which the
  // backend does not recognise. NGINX sets Host: api.go-worship.com; replicate
  // that here so the backend can resolve the system tenant.
  if (upstreamBase === UPSTREAM_DIRECT && UPSTREAM_DIRECT !== UPSTREAM && !headers.has('host')) {
    headers.set('Host', SYSTEM_API_HOST);
  }
  return fetch(`${upstreamBase}${API_PREFIX}${path}`, {
    ...init,
    headers,
    cache: 'no-store',
    signal: init.signal ?? AbortSignal.timeout(29000),
  });
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function readJson(res: Response): Promise<any> {
  const text = await res.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return { message: text };
  }
}

// COOKIE_SECURE=false lets Docker/localhost HTTP override the production default.
const baseCookie = {
  httpOnly: true,
  secure: process.env.COOKIE_SECURE === 'false' ? false : process.env.NODE_ENV === 'production',
  sameSite: 'strict' as const,
  path: '/',
};

export function setSessionCookies(
  res: NextResponse,
  accessToken: string,
  refreshToken?: string,
  rememberMe = false
) {
  // rememberMe: persist access token for 30 days; without it expire in 30 min
  // so the session ends when the backend token expires or the browser closes.
  const accessMaxAge = rememberMe ? 60 * 60 * 24 * 30 : 60 * 30;
  res.cookies.set(ACCESS_COOKIE, accessToken, { ...baseCookie, maxAge: accessMaxAge });
  if (refreshToken) {
    res.cookies.set(REFRESH_COOKIE, refreshToken, {
      ...baseCookie,
      maxAge: 60 * 60 * 24 * 30,
    });
  }
}

export function clearSessionCookies(res: NextResponse) {
  res.cookies.set(ACCESS_COOKIE, '', { ...baseCookie, maxAge: 0 });
  res.cookies.set(REFRESH_COOKIE, '', { ...baseCookie, maxAge: 0 });
  res.cookies.set(CENTRAL_CTX_COOKIE, '', { ...baseCookie, maxAge: 0 });
}

export function setCentralCtxCookie(res: NextResponse, contextReference: string, rememberMe = false) {
  res.cookies.set(CENTRAL_CTX_COOKIE, contextReference, {
    ...baseCookie,
    maxAge: rememberMe ? 60 * 60 * 24 * 30 : 60 * 30,
  });
}

/** HMAC headers that signal SIGNED_SYSTEM_OWNER_OVERRIDE to TenantContextFilter. */
export function buildSystemOwnerHmacHeaders(
  method: string,
  apiPath: string,
): Record<string, string> {
  const secret = process.env.LOGIN_HMAC_SECRET;
  const tenantId = process.env.API_TENANT_ID;
  if (!secret || !tenantId) return {};
  const ts = Date.now();
  const nonce = randomBytes(16).toString('hex');
  // Same canonical format as the login BFF — tenantId|ts|nonce|METHOD|path
  const canonical = `${tenantId}|${ts}|${nonce}|${method}|${apiPath}`;
  const sig = createHmac('sha256', secret).update(canonical, 'utf8').digest('base64');
  return {
    'X-Tenant-Id': tenantId,
    'X-Tenant-Timestamp': String(ts),
    'X-Tenant-Nonce': nonce,
    'X-Tenant-Signature': sig,
  };
}

// The central auth host used by the reference frontend — workspace-context
// requires requests to originate from this host.
const CENTRAL_AUTH_HOST = 'auth.go-worship.com';

/**
 * Obtain a central-auth context reference for the system-owner workspace.
 *
 * The reference SPA calls workspace-context BEFORE login (unauthenticated)
 * from auth.go-worship.com. We replicate that by:
 *   - NOT sending a JWT (unauthenticated call, like the reference SPA)
 *   - Setting Origin to auth.go-worship.com (the central auth host)
 *
 * The backend stores the returned contextReference as a time-limited token
 * linked to the system-owner context. Sending X-Central-Auth-Context with
 * this value on subsequent JWT-authenticated calls overrides PRE_BOUND_CONTEXT
 * and lets the backend resolve system/ endpoints as CENTRAL_API_SYSTEM_OWNER.
 *
 * Returns the contextReference string, or null on failure (non-fatal).
 */
export async function fetchCentralCtxReference(): Promise<string | null> {
  // The workspace-context endpoint performs a CORS check: Origin must equal the
  // effective host of the request.  When we call server-side with Host:api.go-worship.com
  // but Origin:auth.go-worship.com the backend rejects with 403 "Invalid CORS request".
  //
  // Fix: set Host:auth.go-worship.com (the central-auth host) so that:
  //  • actualHost = auth.go-worship.com → SYSTEM_OWNER_DOMAIN context (systemAdmin=true)
  //  • Origin = https://auth.go-worship.com = same host → same-origin → no CORS check
  //
  // upstreamFetch only injects its default Host when headers.has('host') is false,
  // so passing 'host' explicitly overrides it.
  const paths = [
    // Try the central-auth host as the workspace domain first (system owner domain).
    `/public/auth/central/workspace-context?workspace=${encodeURIComponent(CENTRAL_AUTH_HOST)}`,
    // Fallback: empty workspace (endpoint may infer from Origin/Host).
    `/public/auth/central/workspace-context?workspace=`,
  ];
  for (const path of paths) {
    try {
      const res = await upstreamFetch(
        path,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            host: CENTRAL_AUTH_HOST,
            Origin: `https://${CENTRAL_AUTH_HOST}`,
          },
        },
        UPSTREAM_DIRECT
      );
      const text = await res.text();
      // eslint-disable-next-line no-console
      console.log(`[workspace-context] ${path} → ${res.status} ${text.slice(0, 200)}`);
      if (!res.ok) continue;
      const data = JSON.parse(text);
      const ref = (data?.contextReference as string | null) ?? null;
      if (ref) return ref;
    } catch (e) {
      // eslint-disable-next-line no-console
      console.log(`[workspace-context] ${path} → error: ${e}`);
    }
  }
  return null;
}

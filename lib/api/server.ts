import { lookup } from 'node:dns/promises';
import { NextResponse } from 'next/server';
import { visitedDomain } from './church-domain';
import { trustedHostCheck } from './trusted-host';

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

export const isSystemOwnerFrontendHost = (host: string) =>
  SO_FRONTEND_HOSTS.includes(host.split(':')[0].toLowerCase());

export const API_PREFIX = '/api/v1';

export const ACCESS_COOKIE = 'gw_access';
export const REFRESH_COOKIE = 'gw_refresh';

const isTrustedHost = trustedHostCheck({
  addressesOf: async (name) => (await lookup(name, { all: true })).map((record) => record.address),
  findChurch: findChurchTenantId,
  extraAddresses: [process.env.CUSTOM_DOMAIN_INGRESS_IPV6 ?? ''],
});

/**
 * Option A (2026-08-27 backend decision): each church uses its own host.
 *
 * - A church's subdomain or custom domain → that host itself serves the tenant
 *   API (the backend resolves the tenant from the Host header it receives)
 * - Every other host, including one this server does not trust → UPSTREAM
 */
export async function resolveUpstream(host: string): Promise<string> {
  const name = visitedDomain(host, isSystemOwnerFrontendHost);
  return name && (await isTrustedHost(name)) ? `https://${name}` : UPSTREAM;
}

/** Read the X-Forwarded-Host (or Host) header and resolve the upstream base URL. */
export function resolveUpstreamFromHeaders(
  headers: Headers | { get(name: string): string | null }
): Promise<string> {
  return resolveUpstream(headers.get('x-forwarded-host') ?? headers.get('host') ?? '');
}

/**
 * The tenant ID of the church at a web address, or null when there is none.
 * Throws when the API cannot be reached.
 *
 * The API has no lookup for this. It states the tenant it resolved in every reply
 * from the public checkout settings, including the error for a church that has
 * no checkout.
 */
export async function findChurchTenantId(domain: string): Promise<string | null> {
  const res = await upstreamFetch('/public/checkout/config', { headers: { 'X-Tenant-Domain': domain } });
  if (res.status >= 500) throw new Error(`Church lookup failed with ${res.status}`);
  const body = await readJson(res);
  return typeof body?.tenantId === 'string' ? body.tenantId : null;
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
    // The API does not redirect; following one would let a reply choose what this server fetches.
    redirect: 'manual',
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
}

import type { NextRequest, NextResponse } from 'next/server';
import { churchDomain, visitedDomain } from './church-domain';
import { isSystemOwnerFrontendHost, readJson, upstreamFetch } from './server';

/**
 * Server-only. Signs a church account in, from the church's own address or
 * from the platform's.
 *
 * The API looks for an account on the platform unless the sign-in names a church
 * by tenant ID. The ID is needed again for the verification code, so it is kept
 * in a short-lived cookie between the two steps. These calls go straight to the
 * API: the web server in front of a custom domain removes the tenant ID header.
 */
const CHURCH_ROOT_DOMAIN = process.env.CHURCH_ROOT_DOMAIN ?? 'go-worship.com';
const COOKIE = 'gw_signin_church';

/** The church's full web address from what was typed, or null when it cannot be one. */
export const typedChurchDomain = (typed: unknown) => churchDomain(String(typed), CHURCH_ROOT_DOMAIN);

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
 * The church whose address a request arrived on, or null when it is not a
 * church's. Throws when the API cannot be reached.
 */
export async function findVisitedChurch(req: NextRequest) {
  const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host') ?? '';
  const domain = visitedDomain(host, isSystemOwnerFrontendHost);
  if (!domain) return null;
  const tenantId = await findChurchTenantId(domain);
  return tenantId ? { domain, tenantId } : null;
}

export const readSignInChurch = (req: NextRequest) => req.cookies.get(COOKIE)?.value ?? null;

/** Keeps the church for the next sign-in step, or forgets it when given null. */
export function keepSignInChurch(res: NextResponse, tenantId: string | null) {
  res.cookies.set(COOKIE, tenantId ?? '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/bff/auth',
    maxAge: tenantId ? 600 : 0,
  });
  return res;
}

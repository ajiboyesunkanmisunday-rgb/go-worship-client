import type { NextRequest, NextResponse } from 'next/server';
import { visitedDomain } from './church-domain';
import { findChurchTenantId, isSystemOwnerFrontendHost, upstreamFetch, readJson } from './server';

/**
 * Server-only. Signs a church account in on the church's own address.
 *
 * The API looks for an account on the platform unless the sign-in names a church
 * by tenant ID. The ID is needed again for the verification code, so it is kept
 * in a short-lived cookie between the two steps. These calls go straight to the
 * API: the web server in front of a custom domain removes the tenant ID header.
 */
const COOKIE = 'gw_signin_church';
const SETUP_COOKIE = 'gw_domain_setup';

/**
 * The church whose address a request arrived on, or null when it is not a
 * church's. Throws when the API cannot be reached.
 */
export async function findVisitedChurch(req: NextRequest) {
  return findChurchByHost(req.headers.get('x-forwarded-host') ?? req.headers.get('host') ?? '');
}

/** The church that owns a host name, or null when it is not a church's address. Throws when the API cannot be reached. */
export async function findChurchByHost(host: string) {
  const domain = visitedDomain(host, isSystemOwnerFrontendHost);
  if (!domain) return null;
  const tenantId = await findChurchTenantId(domain);
  return tenantId ? { domain, tenantId } : null;
}

/**
 * The church named by the reference in a custom domain setup email, whose link
 * opens on the platform address. Null when the reference is unknown or expired.
 * Throws when the API cannot be reached.
 */
export async function findChurchForDomainSetup(reference: string) {
  const res = await upstreamFetch(
    `/public/auth/central/custom-domain-context?ref=${encodeURIComponent(reference)}`,
    { method: 'POST' }
  );
  if (res.status >= 500) throw new Error(`Domain setup lookup failed with ${res.status}`);
  const body = await readJson(res);
  const domain = typeof body?.tenantDomain === 'string' ? body.tenantDomain : null;
  if (!domain) return null;
  const tenantId = await findChurchTenantId(domain);
  return tenantId ? { domain, tenantId } : null;
}

export const readSignInChurch = (req: NextRequest) => req.cookies.get(COOKIE)?.value ?? null;

/** True when the sign-in in progress came from a custom domain setup link. */
export const readDomainSetup = (req: NextRequest) => req.cookies.get(SETUP_COOKIE)?.value === '1';

/**
 * Keeps the church, and whether the sign-in is for a custom domain setup, for the
 * next sign-in step. Null forgets both.
 */
export function keepSignInChurch(res: NextResponse, tenantId: string | null, viaDomainSetup = false) {
  const options = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/bff/auth',
    maxAge: tenantId ? 600 : 0,
  };
  res.cookies.set(COOKIE, tenantId ?? '', options);
  res.cookies.set(SETUP_COOKIE, tenantId && viaDomainSetup ? '1' : '', options);
  return res;
}

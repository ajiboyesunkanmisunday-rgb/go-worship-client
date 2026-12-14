import type { NextRequest, NextResponse } from 'next/server';
import { isChurchAdmin } from '@/lib/church-access';
import { emailDomain, knownChurch, withKnownChurch } from '@/lib/known-church';
import { PLATFORM_DOMAIN } from '@/lib/web-address';
import { visitedDomain } from './church-domain';
import { findChurchTenantId } from './church-sign-in';
import { isSystemOwnerFrontendHost } from './server';

/**
 * Server-only. Church administrators sign in on the platform's address, where
 * nothing names their church and the API cannot look one up from an email. The
 * website therefore remembers the church in the browser when it sees the
 * account: at registration, after an invitation link, or after a sign-in on a
 * go-worship.com church address.
 */
const COOKIE = 'gw_known_church';

const hostOf = (req: NextRequest) =>
  (req.headers.get('x-forwarded-host') ?? req.headers.get('host') ?? '').split(':')[0].trim().toLowerCase();

export function rememberChurch(req: NextRequest, res: NextResponse, accounts: unknown[], tenantId: string) {
  const named = accounts.filter((account): account is string => typeof account === 'string' && account !== '');
  if (!named.length) return;
  const host = hostOf(req);
  const onPlatformDomain = host === PLATFORM_DOMAIN || host.endsWith(`.${PLATFORM_DOMAIN}`);
  res.cookies.set(COOKIE, withKnownChurch(req.cookies.get(COOKIE)?.value, named, tenantId), {
    httpOnly: true,
    secure: process.env.COOKIE_SECURE === 'false' ? false : process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/bff/auth',
    maxAge: 60 * 60 * 24 * 365,
    // Shared with the church subdomains, so a sign-in there is known on the platform.
    ...(onPlatformDomain ? { domain: PLATFORM_DOMAIN } : {}),
  });
}

/** Remembers the church of a session that has just opened, when it is an administrator's. */
export function rememberChurchAdmin(
  req: NextRequest,
  res: NextResponse,
  claims: { roles?: string[]; tenantId?: string; email?: string; username?: string } | undefined
) {
  if (!claims?.tenantId || !isChurchAdmin(claims.roles ?? [])) return;
  rememberChurch(req, res, [claims.email, claims.username], claims.tenantId);
}

/**
 * The church an account belongs to, when a request on the platform's address
 * does not say. Null leaves the account to be looked up on the platform.
 */
export async function churchForAccount(req: NextRequest, account: string): Promise<string | null> {
  if (!isSystemOwnerFrontendHost(hostOf(req))) return null;
  const remembered = knownChurch(req.cookies.get(COOKIE)?.value, account);
  if (remembered) return remembered;
  // An address at a church's own domain names the church.
  const domain = visitedDomain(emailDomain(account) ?? '', isSystemOwnerFrontendHost);
  if (!domain) return null;
  try {
    return await findChurchTenantId(domain);
  } catch (error) {
    console.error('Could not look up the church for an email domain', error);
    return null;
  }
}

import type { NextRequest, NextResponse } from 'next/server';
import { churchDomain } from './church-domain';

/**
 * Server-only. Signs a church account in from the platform's own address.
 *
 * The API looks for an account on the platform unless the request carries a
 * sign-in context for a church, which it issues to its central sign-in host. The
 * context is needed again for the verification code and first password, so it is
 * kept in a short-lived cookie between those steps.
 */
export type ChurchSignIn = { reference: string; domain: string };

const CENTRAL_AUTH_URL = (process.env.CENTRAL_AUTH_URL ?? 'https://auth.go-worship.com').replace(/\/$/, '');
const CHURCH_ROOT_DOMAIN = process.env.CHURCH_ROOT_DOMAIN ?? 'go-worship.com';
const COOKIE = 'gw_church_signin';

/** The church's full web address from what was typed, or null when it cannot be one. */
export const typedChurchDomain = (typed: unknown) => churchDomain(String(typed), CHURCH_ROOT_DOMAIN);

/** Null when the API knows no church at that address. Throws when the API cannot be reached. */
export async function startChurchSignIn(domain: string): Promise<ChurchSignIn | null> {
  const res = await fetch(
    `${CENTRAL_AUTH_URL}/api/v1/public/auth/central/workspace-context?workspace=${encodeURIComponent(domain)}`,
    { method: 'POST', headers: { Accept: 'application/json' }, cache: 'no-store', signal: AbortSignal.timeout(15000) }
  );
  if (res.status >= 500) throw new Error(`Church sign-in context failed with ${res.status}`);
  const body = (await res.json().catch(() => null)) as { contextReference?: string } | null;
  return res.ok && body?.contextReference ? { reference: body.contextReference, domain } : null;
}

export function churchSignInHeaders(church: ChurchSignIn | null): Record<string, string> {
  return church ? { 'X-Central-Auth-Context': church.reference, 'X-Tenant-Domain': church.domain } : {};
}

export function readChurchSignIn(req: NextRequest): ChurchSignIn | null {
  const [reference, domain] = req.cookies.get(COOKIE)?.value.split(' ') ?? [];
  return reference && domain ? { reference, domain } : null;
}

/** Keeps the context for the next sign-in step, or removes it when there is none. */
export function keepChurchSignIn(res: NextResponse, church: ChurchSignIn | null) {
  res.cookies.set(COOKIE, church ? `${church.reference} ${church.domain}` : '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/bff/auth',
    maxAge: church ? 600 : 0,
  });
  return res;
}

import type { NextRequest } from 'next/server';
import { maySignInOnPlatform } from '@/lib/church-access';
import { tokenRoles } from '@/lib/token-roles';
import { isSystemOwnerFrontendHost, upstreamFetch } from './server';

/**
 * Server-only. Whether a completed sign-in must not get a session, because it is
 * on the platform's address and the account is not an administrator's. The
 * session the API opened is ended first.
 */
export async function refusedOnPlatform(req: NextRequest, accessToken: string): Promise<boolean> {
  const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host') ?? '';
  if (!isSystemOwnerFrontendHost(host) || maySignInOnPlatform(tokenRoles(accessToken))) return false;
  try {
    await upstreamFetch('/auth/logout', {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}` },
    });
  } catch (error) {
    console.error('Could not end a refused session', error);
  }
  return true;
}

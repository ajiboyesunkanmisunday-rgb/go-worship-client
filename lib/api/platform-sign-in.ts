import type { NextRequest } from 'next/server';
import { maySignInOnPlatform } from '@/lib/church-access';
import { tokenRoles } from '@/lib/token-roles';
import { isSystemOwnerFrontendHost, upstreamFetch } from './server';

/**
 * Server-only. Whether a completed sign-in must not get a session, because it is
 * on the platform's address and the account is not the platform's own. The
 * session the API opened is ended first. `churchAdminAllowed` lets a church
 * administrator through, for a first password change or a custom domain setup.
 */
export async function refusedOnPlatform(req: NextRequest, accessToken: string, churchAdminAllowed = false): Promise<boolean> {
  const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host') ?? '';
  if (!isSystemOwnerFrontendHost(host) || maySignInOnPlatform(tokenRoles(accessToken), churchAdminAllowed)) return false;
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

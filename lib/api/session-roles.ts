import { cookies } from 'next/headers';
import { ACCESS_COOKIE } from '@/lib/api/server';

/**
 * Roles of the signed-in user, read on the server from the access token. The
 * signature is not checked: the result decides what is shown, and the API
 * authorises every request.
 */
export async function sessionRoles(): Promise<string[]> {
  const payload = (await cookies()).get(ACCESS_COOKIE)?.value.split('.')[1];
  if (!payload) return [];
  try {
    const claims = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    return Array.isArray(claims?.roles) ? claims.roles.map(String) : [];
  } catch (error) {
    console.error('Could not read roles from the access token', error);
    return [];
  }
}

import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { ACCESS_COOKIE } from '@/lib/api/server';

/**
 * Roles of the signed-in user, read from the access token so the page offers
 * only the portals the account can open. The signature is not checked: the
 * result decides which links are shown, and the API authorises every request.
 */
export async function GET() {
  const token = (await cookies()).get(ACCESS_COOKIE)?.value;
  return NextResponse.json(
    { roles: rolesFromToken(token) },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}

function rolesFromToken(token: string | undefined): string[] {
  const payload = token?.split('.')[1];
  if (!payload) return [];
  try {
    const claims = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    return Array.isArray(claims?.roles) ? claims.roles.map(String) : [];
  } catch (error) {
    console.error('Could not read roles from the access token', error);
    return [];
  }
}

/**
 * The roles named in an access token. The signature is not checked: the API
 * authorises every request. A token that cannot be read names no role.
 */
export function tokenRoles(accessToken: string | undefined): string[] {
  const payload = accessToken?.split('.')[1];
  if (!payload) return [];
  try {
    const claims = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    return Array.isArray(claims?.roles) ? claims.roles.map(String) : [];
  } catch (error) {
    console.error('Could not read roles from the access token', error);
    return [];
  }
}

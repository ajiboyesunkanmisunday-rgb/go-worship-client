/** Whether a church's own address offers Google, which is only for its members. */
export function googleOffered(
  site: { contextType?: string; authentication?: { customerGoogleLogin?: boolean } } | null,
  clientId: string
): boolean {
  return Boolean(clientId) && site?.contextType === 'TENANT' && (site.authentication?.customerGoogleLogin ?? true);
}

/** The reference carried by the link in a custom domain setup email, when `path` is that link. */
export function domainSetupReference(path: string | null): string | null {
  if (!path?.startsWith('/ministry/custom-domain?')) return null;
  return new URLSearchParams(path.slice(path.indexOf('?') + 1)).get('ref') || null;
}

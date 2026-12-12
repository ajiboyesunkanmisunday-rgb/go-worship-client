/**
 * The workspace ID the server derives from a church's legal name when a new
 * church is created without one. The server may add an ending to keep it unique.
 */
export function workspaceSlug(legalName: string): string {
  const source = legalName.trim();
  if (!source) return '';
  const slug = source
    .normalize('NFKD')
    .replace(/\p{M}+/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 50)
    .replace(/-+$/g, '');
  return slug || 'workspace';
}

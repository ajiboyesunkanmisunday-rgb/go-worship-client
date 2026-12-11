import type { SiteTemplateContent } from './tenant';

/**
 * The content of a site's own copy of a library template. An uploaded template is
 * marked as a library entry, and a copy that keeps the mark cannot be installed.
 */
export function installedCopy<T extends SiteTemplateContent | Record<string, unknown>>(content: T, libraryCode: string | undefined): T {
  const metadata = (content as Record<string, unknown>)['metadata'] as Record<string, unknown> | undefined;
  return { ...content, metadata: { ...metadata, libraryOrigin: libraryCode, libraryEntry: false } };
}

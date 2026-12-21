import { headers } from 'next/headers';
import { unstable_cache } from 'next/cache';
import { resolveUpstreamFromHeaders, upstreamFetch } from './server';
import { SITE_CONTEXT_TAG } from './site-changed';
import { siteContextFrom, type SiteBranding, type SiteContext } from './site-context';
import { templatePhotos } from './site-photos';

export type {
  SiteBranding,
  SiteNavItem,
  SitePlatformLanding,
  SiteFooterConfig,
  SiteTemplatePage,
  SiteAuthentication,
  SiteRegistration,
  SubscriptionAccess,
  SiteContext,
} from './site-context';

type R = Record<string, unknown>;

/**
 * Fetches the public site context for the current host.
 * Authorized by go-worship-frontend-spec.md — GET /public/site?templateType=WEB.
 * Returns null on any error or non-2xx response (caller falls back to defaults).
 * Cached per host for 60 s — avoids hitting the backend on every SSR render.
 */
async function _fetchSiteContextRaw(upstreamBase: string): Promise<SiteContext | null> {
  try {
    const res = await upstreamFetch(
      '/public/site?templateType=WEB',
      { method: 'GET' },
      upstreamBase
    );
    if (!res.ok) return null;
    return siteContextFrom((await res.json()) as R);
  } catch {
    return null;
  }
}

export const fetchSiteContext = unstable_cache(
  _fetchSiteContextRaw,
  ['go-worship-site-context'],
  { revalidate: 60, tags: [SITE_CONTEXT_TAG] }
);

/** The photos inside the active template. Throws when the API cannot be reached. */
export const fetchTemplatePhotos = unstable_cache(
  async (upstreamBase: string) => {
    const res = await upstreamFetch('/public/site?templateType=WEB', { method: 'GET' }, upstreamBase);
    if (!res.ok) throw new Error(`Site lookup failed with ${res.status}`);
    const json = (await res.json()) as R;
    return templatePhotos((((json.data ?? json) as R).siteTemplate as R | undefined)?.content);
  },
  ['go-worship-template-photos'],
  { revalidate: 60, tags: [SITE_CONTEXT_TAG] }
);

/** Public branding (logo, name, contact details) of the church serving the current request host. */
export async function fetchRequestBranding(): Promise<SiteBranding | undefined> {
  const context = await fetchSiteContext(await resolveUpstreamFromHeaders(await headers()));
  return context?.branding;
}


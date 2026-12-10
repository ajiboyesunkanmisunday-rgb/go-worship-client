import { headers } from 'next/headers';
import { fetchSiteContext } from '@/lib/api/bootstrap';
import { resolveUpstreamFromHeaders } from '@/lib/api/server';
import { SiteFooter } from './site-footer';

/** The footer for server pages that do not otherwise load the site context. */
export async function RequestSiteFooter() {
  const context = await fetchSiteContext(resolveUpstreamFromHeaders(await headers()));
  return <SiteFooter context={context} />;
}

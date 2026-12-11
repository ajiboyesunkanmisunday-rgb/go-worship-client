import { headers } from 'next/headers';
import { PublicPageFrame } from '@/components/landing/public-page-frame';
import { fetchSiteContext } from '@/lib/api/bootstrap';
import { resolveUpstreamFromHeaders } from '@/lib/api/server';

/** Frame for the public church pages: the site navigation above a centred content column. */
export async function PublicPageShell({ children }: { children: React.ReactNode }) {
  const context = await fetchSiteContext(resolveUpstreamFromHeaders(await headers()));

  return <PublicPageFrame context={context}>{children}</PublicPageFrame>;
}

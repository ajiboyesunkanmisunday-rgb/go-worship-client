import { headers } from 'next/headers';
import { PublicPageFrame, type PublicPageProps } from '@/components/landing/public-page-frame';
import { fetchSiteContext } from '@/lib/api/bootstrap';
import { resolveUpstreamFromHeaders } from '@/lib/api/server';

/** The public page frame, filled in from the website this request is for. */
export async function PublicPageShell(props: PublicPageProps) {
  const context = await fetchSiteContext(await resolveUpstreamFromHeaders(await headers()));

  return <PublicPageFrame context={context} {...props} />;
}

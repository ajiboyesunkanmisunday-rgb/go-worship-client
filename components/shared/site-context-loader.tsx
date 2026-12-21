import { headers } from 'next/headers';
import { fetchSiteContext } from '@/lib/api/bootstrap';
import { resolveUpstreamFromHeaders } from '@/lib/api/server';
import { SiteContextProvider } from '@/lib/site-context';

/** Supplies the branding of the church that owns the current address. */
export async function SiteContextLoader({ children }: { children: React.ReactNode }) {
  const context = await fetchSiteContext(await resolveUpstreamFromHeaders(await headers()));
  return (
    <SiteContextProvider value={{ loaded: true, context }}>{children}</SiteContextProvider>
  );
}

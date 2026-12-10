import { headers } from 'next/headers';
import { PublicNav } from '@/components/landing/public-nav';
import { SiteFooter } from '@/components/landing/site-footer';
import { fetchSiteContext } from '@/lib/api/bootstrap';
import { resolveUpstreamFromHeaders } from '@/lib/api/server';

/** Frame for the public church pages: the site navigation above a centred content column. */
export async function PublicPageShell({ children }: { children: React.ReactNode }) {
  const hdrs = await headers();
  const context = await fetchSiteContext(resolveUpstreamFromHeaders(hdrs));

  return (
    <div className="flex min-h-screen flex-col bg-[#fafbff]">
      <PublicNav context={context} />
      <main className="mx-auto w-full max-w-6xl flex-1 px-6 pb-20 pt-32 lg:px-10">{children}</main>
      <SiteFooter context={context} />
    </div>
  );
}

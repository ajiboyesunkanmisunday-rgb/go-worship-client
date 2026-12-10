import { headers } from 'next/headers';
import { PublicNav } from '@/components/landing/public-nav';
import { fetchSiteContext } from '@/lib/api/bootstrap';
import { resolveUpstreamFromHeaders } from '@/lib/api/server';

/** Frame for the public church pages: the site navigation above a centred content column. */
export async function PublicPageShell({ children }: { children: React.ReactNode }) {
  const hdrs = await headers();
  const context = await fetchSiteContext(resolveUpstreamFromHeaders(hdrs));

  return (
    <div className="min-h-screen bg-[#fafbff]">
      <PublicNav context={context} />
      <main className="mx-auto max-w-6xl px-6 pb-20 pt-32 lg:px-10">{children}</main>
    </div>
  );
}

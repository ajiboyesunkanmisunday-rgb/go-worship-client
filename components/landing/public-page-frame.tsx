import type { SiteContext } from '@/lib/api/site-context';
import { PublicNav } from './public-nav';
import { SiteFooter } from './site-footer';

/** The site navigation and footer around a centred content column. */
export function PublicPageFrame({ context, children }: { context: SiteContext | null; children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-[#fafbff]">
      <PublicNav context={context} />
      <main className="mx-auto w-full max-w-6xl flex-1 px-6 pb-20 pt-32 lg:px-10">{children}</main>
      <SiteFooter context={context} />
    </div>
  );
}

import type { CSSProperties } from 'react';
import type { SiteContext } from '@/lib/api/site-context';
import { themeColours } from '@/lib/api/template-design';
import { cn } from '@/lib/utils';
import { pageColours, siteColourVars } from '@/lib/site-colours';
import { pageHeading, type PageKey } from '@/lib/site-text';
import { ClosingInvitation, PageHero, type PageHeading } from './page-design';
import { PublicNav } from './public-nav';
import { SiteFooter } from './site-footer';
import { designVars } from './template-sections';

export type PublicPageProps = {
  /** A page whose banner words a template can change; otherwise give `heading`. */
  page?: PageKey;
  heading?: PageHeading & { photo?: string };
  /** Ends the page with the template's invitation to take a next step. */
  invite?: boolean;
  children: React.ReactNode;
};

/** The site navigation, banner and footer around a centred content column. Without a banner the navigation sits on a solid bar. */
export function PublicPageFrame({ context, page, heading, invite, children }: PublicPageProps & { context: SiteContext | null }) {
  const design = context?.design ?? { layout: 'classic' as const };
  const { primary, accent } = themeColours(context?.design, context?.branding);
  const invitation = invite ? context?.landing?.nextSteps : undefined;
  const banner = page ? pageHeading(page, context?.siteText, context?.contextType === 'SYSTEM_OWNER') : heading;

  return (
    <div
      className="flex min-h-screen flex-col bg-[var(--tpl-band,#fafbff)]"
      data-template-layout={design.layout}
      // Buttons and links inside the page take the site's color.
      style={
        {
          ...designVars(design, primary, accent),
          ...siteColourVars(pageColours(context?.design?.colours, context?.branding)),
          '--brand-blue': primary,
        } as CSSProperties
      }
    >
      <PublicNav context={context} overBanner={Boolean(banner)} />
      {banner && <PageHero {...banner} photo={heading?.photo ?? context?.photos?.hero} />}
      <main className={cn('mx-auto w-full max-w-6xl flex-1 px-6 pb-24 lg:px-10', banner ? 'pt-10 lg:pt-14' : 'pt-28 lg:pt-32')}>
        {children}
      </main>
      {invitation && <ClosingInvitation invitation={invitation} photo={context?.photos?.detail} />}
      <SiteFooter context={context} />
    </div>
  );
}

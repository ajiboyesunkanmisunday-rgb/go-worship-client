import './globals.css';
import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { NuqsAdapter } from 'nuqs/adapters/next/app';
import { poppins, plusJakartaSans } from '@/providers/font';
import { cn } from '@/lib/utils';
import { CSSProperties, ReactNode, Suspense } from 'react';
import { Toaster } from '@/components/ui/sonner';
import { RefreshOnSiteChange } from '@/components/shared/refresh-on-site-change';
import { TableLabels } from '@/components/shared/table-labels';
import { fetchRequestBranding } from '@/lib/api/bootstrap';
import { brandColourVars } from '@/lib/api/template-design';

/** The tab title, icons and share picture belong to whichever church owns the address. */
export async function generateMetadata(): Promise<Metadata> {
  const branding = await fetchRequestBranding();
  const name = branding?.pageTitle ?? 'Go Worship';
  const host = (await headers()).get('x-forwarded-host') ?? (await headers()).get('host');
  const description = branding?.description ?? name;
  return {
    // Share pictures must be full addresses, on the address being visited.
    metadataBase: host ? new URL(`https://${host.split(',')[0].trim()}`) : undefined,
    title: { default: name, template: `%s — ${name}` },
    description,
    icons: { icon: branding?.faviconUrl ?? '/icon.svg', apple: branding?.touchIconUrl },
    openGraph: branding?.shareImageUrl
      ? { title: name, description, images: [branding.shareImageUrl] }
      : undefined,
  };
}

type Props = Readonly<{
  children: ReactNode;
  modal: ReactNode;
}>;

export default async function RootLayout({ children, modal }: Props) {
  const branding = await fetchRequestBranding();

  return (
    <html lang="en" style={brandColourVars(branding) as CSSProperties} suppressHydrationWarning>
      <body
        className={cn(
          poppins.variable,
          plusJakartaSans.variable,
          'antialiased'
        )}
      >
        <NuqsAdapter>
          {children}
          {modal}
        </NuqsAdapter>
        <RefreshOnSiteChange />
        <TableLabels />
        <Suspense>
          <Toaster />
        </Suspense>
      </body>
    </html>
  );
}

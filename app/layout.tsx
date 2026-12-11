import './globals.css';
import type { Metadata } from 'next';
import { NuqsAdapter } from 'nuqs/adapters/next/app';
import { poppins, plusJakartaSans } from '@/providers/font';
import { cn } from '@/lib/utils';
import { CSSProperties, ReactNode, Suspense } from 'react';
import { Toaster } from '@/components/ui/sonner';
import { RefreshOnSiteChange } from '@/components/shared/refresh-on-site-change';
import { fetchRequestBranding } from '@/lib/api/bootstrap';
import { brandColourVars } from '@/lib/api/template-design';

/** The tab title and icon belong to whichever church owns the address. */
export async function generateMetadata(): Promise<Metadata> {
  const branding = await fetchRequestBranding();
  const name = branding?.pageTitle ?? 'Go Worship';
  return {
    title: { default: name, template: `%s — ${name}` },
    description: branding?.description ?? name,
    icons: { icon: branding?.faviconUrl ?? '/icon.svg' },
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
        <Suspense>
          <Toaster />
        </Suspense>
      </body>
    </html>
  );
}

'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { cn } from '@/lib/utils';
import type { SiteContext } from '@/lib/api/bootstrap';
import { themeColours } from '@/lib/api/template-design';
import { accountLink, headerLinks, headerMenu } from '@/lib/header-links';
import { NavLinks } from './nav-links';
import { PhoneMenu } from './phone-menu';
import { brandInitials } from '@/lib/brand-asset';
import { siteWords } from '@/lib/site-text';

export function PublicNav({
  context,
  overBanner,
}: {
  context: SiteContext | null;
  /** Clear with light text until the page scrolls, for pages that open with a picture. */
  overBanner?: boolean;
}) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const { primary } = themeColours(context?.design, context?.branding);
  const platformName = context?.branding?.organizationName ?? 'Go Worship';
  const say = siteWords(context?.siteText, platformName);
  const flatLinks = headerLinks(context?.navigation ?? [], say('header.contactLabel'));
  // A church's own header groups related pages; the platform's stays a plain row.
  const links = context?.contextType === 'TENANT' ? headerMenu(flatLinks) : flatLinks;
  const account = accountLink(context, { create: say('header.createLabel'), join: say('header.joinLabel') });

  const primaryStyle = { background: primary };
  const light = overBanner && !scrolled;
  const branding = context?.branding;
  const logoUrl = (light ? branding?.darkLogoUrl : undefined) ?? branding?.markUrl;

  return (
    <nav
      className={cn(
        'fixed inset-x-0 top-0 z-50 transition-all duration-300',
        light ? 'site-on-colour bg-transparent' : scrolled ? 'bg-[color-mix(in_srgb,var(--site-background,#fff)_95%,transparent)] shadow-sm backdrop-blur-md' : 'bg-[var(--site-background,#fff)] border-b border-[#f0f0f0]'
      )}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 py-4 sm:px-6 lg:px-10">
        <Link href="/" className="flex items-center gap-3">
          {logoUrl ? (
            <Image
              src={logoUrl}
              unoptimized
              alt={platformName}
              width={36}
              height={36}
              className="size-9 rounded-lg object-contain"
            />
          ) : (
            <div
              className="flex size-9 items-center justify-center rounded-lg text-[15px] font-bold text-white"
              style={primaryStyle}
            >
              {brandInitials(platformName)}
            </div>
          )}
          <span className={cn('text-[15px] font-bold tracking-tight sm:text-[17px]', light ? 'text-white' : 'text-[color:var(--site-heading,#111)]')}>
            {platformName}
          </span>
        </Link>

        <div className="flex shrink-0 items-center gap-1 sm:gap-4">
          <NavLinks links={links} scrolled={!light} />
          {account && (
            <Link
              href={account.href}
              className={cn('hidden whitespace-nowrap text-[14px] font-semibold sm:block', light ? 'text-white' : 'text-[color:var(--site-heading,#111)]')}
            >
              {account.label}
            </Link>
          )}
          <Link
            href="/auth/login"
            className={cn(
              'whitespace-nowrap rounded-full px-4 py-2 text-[14px] font-semibold text-white sm:px-5 transition-opacity hover:opacity-90',
              light && 'bg-white/15 backdrop-blur-sm'
            )}
            style={light ? undefined : primaryStyle}
          >
            {say('header.signInLabel')}
          </Link>
          <PhoneMenu links={account ? [...links, account] : links} className={light ? 'text-white' : 'text-[color:var(--site-heading,#111)]'} />
        </div>
      </div>
    </nav>
  );
}

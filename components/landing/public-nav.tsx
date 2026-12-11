'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { cn } from '@/lib/utils';
import type { SiteContext } from '@/lib/api/bootstrap';
import { themeColours } from '@/lib/api/template-design';
import { accountLink, headerLinks } from '@/lib/header-links';
import { PhoneMenu } from './phone-menu';

export function PublicNav({ context }: { context: SiteContext | null }) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const { primary } = themeColours(context?.design, context?.branding);
  const logoUrl = context?.branding?.logoUrl;
  const platformName = context?.branding?.organizationName ?? 'Go Worship';
  const links = headerLinks(context?.navigation ?? []);
  const account = accountLink(context);

  const primaryStyle = { background: primary };

  return (
    <nav
      className={cn(
        'fixed inset-x-0 top-0 z-50 transition-all duration-300',
        scrolled ? 'bg-white/95 shadow-sm backdrop-blur-md' : 'bg-white border-b border-[#f0f0f0]'
      )}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 py-4 sm:px-6 lg:px-10">
        <Link href="/" className="flex items-center gap-3">
          {logoUrl ? (
            <Image
              src={logoUrl}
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
              {platformName.charAt(0)}
            </div>
          )}
          <span className="text-[15px] font-bold tracking-tight text-[#111] sm:text-[17px]">
            {platformName}
          </span>
        </Link>

        <div className="flex shrink-0 items-center gap-1 sm:gap-4">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="hidden whitespace-nowrap text-[14px] font-medium text-[#555] hover:text-[#111] transition-colors xl:block"
            >
              {link.label}
            </Link>
          ))}
          {account && (
            <Link href={account.href} className="hidden whitespace-nowrap text-[14px] font-semibold text-[#111] sm:block">
              {account.label}
            </Link>
          )}
          <Link
            href="/auth/login"
            className="whitespace-nowrap rounded-full px-4 py-2 text-[14px] font-semibold text-white sm:px-5 transition-opacity hover:opacity-90"
            style={primaryStyle}
          >
            Sign in
          </Link>
          <PhoneMenu links={account ? [...links, account] : links} className="text-[#111]" />
        </div>
      </div>
    </nav>
  );
}

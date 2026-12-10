'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { cn } from '@/lib/utils';
import type { SiteContext } from '@/lib/api/bootstrap';
import { themeColours } from '@/lib/api/template-design';

function routeToHref(route: string): string {
  if (route === '/login') return '/auth/login';
  if (route.startsWith('/register')) return '/auth/signup';
  return route;
}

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
  const nav = context?.navigation ?? [];

  const primaryStyle = { background: primary };

  return (
    <nav
      className={cn(
        'fixed inset-x-0 top-0 z-50 transition-all duration-300',
        scrolled ? 'bg-white/95 shadow-sm backdrop-blur-md' : 'bg-white border-b border-[#f0f0f0]'
      )}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4 lg:px-10">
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
          <span className="text-[17px] font-bold tracking-tight text-[#111]">
            {platformName}
          </span>
        </Link>

        <div className="flex items-center gap-6">
          {nav
            .filter((item) => !item.label.toLowerCase().includes('sign') && item.label.toLowerCase() !== 'login')
            .map((item) => (
              <Link
                key={item.route}
                href={routeToHref(item.route)}
                className="hidden text-[14px] font-medium text-[#555] hover:text-[#111] transition-colors sm:block"
              >
                {item.label}
              </Link>
            ))}
          <Link
            href="/auth/login"
            className="rounded-full px-5 py-2 text-[14px] font-semibold text-white transition-opacity hover:opacity-90"
            style={primaryStyle}
          >
            Sign in
          </Link>
        </div>
      </div>
    </nav>
  );
}

'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, ChevronDown } from 'lucide-react';
import type { SiteContext, SiteNavItem } from '@/lib/api/bootstrap';
import { cn } from '@/lib/utils';

function routeToHref(route: string): string {
  if (route === '/login') return '/auth/login';
  if (route.startsWith('/register')) return '/auth/signup';
  return route;
}

function NavLinks({ items, scrolled }: { items: SiteNavItem[]; scrolled: boolean }) {
  return (
    <>
      {items.map((item) => {
        const href = routeToHref(item.route);
        const isSignIn = item.label.toLowerCase().includes('sign') || item.label.toLowerCase() === 'login';
        if (isSignIn) return null;
        return (
          <Link
            key={item.route}
            href={href}
            className={cn(
              'hidden text-[14px] font-medium transition-colors sm:block',
              scrolled ? 'text-[#333] hover:text-[#111]' : 'text-white/80 hover:text-white'
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </>
  );
}

export function SystemLandingPage({ context }: { context: SiteContext }) {
  const [scrolled, setScrolled] = useState(false);

  const primary = context.branding?.primaryColor ?? '#263C87';
  const secondary = context.branding?.secondaryColor ?? '#0F172A';
  const accent = context.branding?.accentColor ?? '#FAA320';
  const logoUrl = context.branding?.logoUrl;
  const platformName = context.branding?.organizationName ?? context.displayName ?? 'Go Worship';
  const tagline = context.branding?.tagline;

  const landing = context.platformLanding;
  const nav = context.navigation ?? [];
  const footer = context.footer;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const heroGradient = `linear-gradient(140deg, ${secondary} 0%, ${primary} 60%, ${primary}cc 100%)`;
  const primaryStyle = { background: primary };
  const accentStyle = { color: accent };

  const heroTitle = landing?.hero?.title ?? `The platform behind a more connected church.`;
  const heroEyebrow = landing?.hero?.eyebrow ?? 'THE CONNECTED CHURCH PLATFORM';
  const heroDescription = landing?.hero?.description ?? `Give your team a clearer way to coordinate people, events, communications and giving — while each church keeps its own identity.`;
  const features = landing?.features ?? [];
  const heroActions = landing?.actions ?? [];
  const nextSteps = landing?.nextSteps;

  return (
    <div className="min-h-screen bg-white font-sans antialiased">
      {/* Nav */}
      <nav
        className={cn(
          'fixed inset-x-0 top-0 z-50 transition-all duration-300',
          scrolled ? 'bg-white/95 shadow-sm backdrop-blur-md' : 'bg-transparent'
        )}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4 lg:px-10">
          <div className="flex items-center gap-3">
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
            <span
              className={cn(
                'text-[17px] font-bold tracking-tight transition-colors',
                scrolled ? 'text-[#111]' : 'text-white'
              )}
            >
              {platformName}
            </span>
          </div>

          <div className="flex items-center gap-6">
            <NavLinks items={nav} scrolled={scrolled} />
            <Link
              href="/auth/login"
              className={cn(
                'rounded-full px-5 py-2 text-[14px] font-semibold transition-all',
                scrolled
                  ? 'text-white hover:opacity-90'
                  : 'bg-white/15 text-white backdrop-blur-sm hover:bg-white/25'
              )}
              style={scrolled ? primaryStyle : undefined}
            >
              Sign in
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section
        className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-6 pb-28 pt-32 text-center"
        style={{ background: heroGradient }}
      >
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -left-40 -top-40 size-[600px] rounded-full bg-white/[0.04]" />
          <div className="absolute -bottom-60 -right-32 size-[700px] rounded-full bg-white/[0.04]" />
          <div className="absolute left-1/2 top-1/2 size-[900px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/[0.025]" />
          <svg className="absolute inset-0 h-full w-full opacity-[0.04]" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <pattern id="grid" width="48" height="48" patternUnits="userSpaceOnUse">
                <path d="M 48 0 L 0 0 0 48" fill="none" stroke="white" strokeWidth="1" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#grid)" />
          </svg>
        </div>

        {logoUrl && (
          <div className="relative mb-8">
            <div className="absolute inset-0 rounded-2xl bg-white/20 blur-xl" />
            <Image
              src={logoUrl}
              alt={platformName}
              width={80}
              height={80}
              className="relative size-20 rounded-2xl object-contain shadow-2xl"
            />
          </div>
        )}

        <div className="relative mx-auto max-w-4xl">
          {heroEyebrow && (
            <span
              className="mb-6 inline-block rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-[13px] font-semibold tracking-widest text-white/90 backdrop-blur-sm"
              style={{ borderColor: `${accent}50`, color: accent }}
            >
              {heroEyebrow}
            </span>
          )}

          <h1 className="text-[44px] font-extrabold leading-tight tracking-tight text-white lg:text-[68px]">
            {heroTitle}
          </h1>

          {tagline && (
            <p className="mx-auto mt-3 max-w-xl text-[16px] italic text-white/60">
              {tagline}
            </p>
          )}

          <p className="mx-auto mt-6 max-w-2xl text-[18px] leading-relaxed text-white/75 lg:text-[20px]">
            {heroDescription}
          </p>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
            <Link
              href="/auth/login"
              className="flex h-[56px] items-center gap-2 rounded-full bg-white px-8 text-[16px] font-bold transition-opacity hover:opacity-90"
              style={{ color: primary }}
            >
              Sign in to your account
              <ArrowRight className="size-5" />
            </Link>
            {heroActions.filter(a => !a.label.toLowerCase().includes('sign')).map((action) => (
              <Link
                key={action.route}
                href={routeToHref(action.route)}
                className="flex h-[56px] items-center gap-2 rounded-full border-2 border-white/30 px-8 text-[16px] font-semibold text-white backdrop-blur-sm transition-colors hover:border-white/60 hover:bg-white/10"
              >
                {action.label}
              </Link>
            ))}
          </div>
        </div>

        <div className="absolute bottom-10 flex flex-col items-center gap-1">
          <ChevronDown className="size-6 animate-bounce text-white/40" />
        </div>
      </section>

      {/* Features */}
      {features.length > 0 && (
        <section className="bg-[#fafbff] px-6 py-24">
          <div className="mx-auto max-w-6xl">
            {landing?.detailsTitle && (
              <div className="mb-14 text-center">
                <span
                  className="inline-block rounded-full px-4 py-1.5 text-[13px] font-semibold"
                  style={{ background: `${primary}12`, color: primary }}
                >
                  Platform capabilities
                </span>
                <h2 className="mt-4 text-[36px] font-extrabold text-[#111] lg:text-[44px]">
                  {landing.detailsTitle}
                </h2>
              </div>
            )}

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-2">
              {features.map(({ title, description }) => (
                <div
                  key={title}
                  className="group rounded-2xl border border-[#eee] bg-white p-7 shadow-sm transition-shadow hover:shadow-md"
                >
                  <div
                    className="mb-4 inline-block size-2 rounded-full"
                    style={{ background: accent }}
                  />
                  <h3 className="text-[17px] font-bold text-[#111]">{title}</h3>
                  <p className="mt-2 text-[14px] leading-relaxed text-[#666]">{description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Next steps / CTA */}
      {nextSteps && (
        <section className="px-6 py-24">
          <div
            className="relative mx-auto max-w-4xl overflow-hidden rounded-3xl px-8 py-16 text-center lg:px-16"
            style={{ background: heroGradient }}
          >
            <div className="pointer-events-none absolute inset-0 overflow-hidden">
              <div className="absolute -right-16 -top-16 size-64 rounded-full bg-white/10" />
              <div className="absolute -bottom-10 -left-10 size-48 rounded-full bg-white/10" />
            </div>
            <div className="relative">
              {nextSteps.eyebrow && (
                <span style={accentStyle} className="text-[13px] font-semibold uppercase tracking-widest">
                  {nextSteps.eyebrow}
                </span>
              )}
              {nextSteps.title && (
                <h2 className="mt-3 text-[32px] font-extrabold text-white lg:text-[40px]">
                  {nextSteps.title}
                </h2>
              )}
              {nextSteps.description && (
                <p className="mt-4 text-[16px] text-white/75">
                  {nextSteps.description}
                </p>
              )}
              {nextSteps.actions && nextSteps.actions.length > 0 && (
                <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
                  {nextSteps.actions.map((action, i) => (
                    <Link
                      key={action.route}
                      href={routeToHref(action.route)}
                      className={cn(
                        'flex h-[52px] items-center gap-2 rounded-full px-8 text-[15px] font-bold transition-opacity hover:opacity-90',
                        i === 0
                          ? 'bg-white'
                          : 'border-2 border-white/40 text-white hover:border-white hover:bg-white/10'
                      )}
                      style={i === 0 ? { color: primary } : undefined}
                    >
                      {action.label}
                      {i === 0 && <ArrowRight className="size-4" />}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Footer */}
      <footer className="border-t border-[#f0f0f0] bg-white px-6 py-10">
        <div className="mx-auto max-w-7xl">
          {footer?.headline && (
            <p className="mb-6 max-w-xl text-[15px] font-semibold text-[#111]">
              {footer.headline}
            </p>
          )}
          <div className="flex flex-col items-start gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2">
              {logoUrl ? (
                <Image src={logoUrl} alt={platformName} width={24} height={24} className="size-6 rounded-md object-contain" />
              ) : (
                <div
                  className="flex size-6 items-center justify-center rounded-md text-[11px] font-bold text-white"
                  style={primaryStyle}
                >
                  {platformName.charAt(0)}
                </div>
              )}
              <span className="text-[14px] font-bold text-[#111]">{platformName}</span>
            </div>
            {footer?.links && footer.links.length > 0 && (
              <div className="flex flex-wrap gap-4">
                {footer.links.map((link) => (
                  <Link
                    key={link.route}
                    href={routeToHref(link.route)}
                    className="text-[13px] text-[#999] hover:text-[#333]"
                  >
                    {link.label}
                  </Link>
                ))}
              </div>
            )}
          </div>
          <div className="mt-6 flex flex-col gap-1 text-[12px] text-[#bbb] sm:flex-row sm:items-center sm:justify-between">
            <p>© {new Date().getFullYear()} {platformName}. All rights reserved.</p>
            {footer?.poweredByText && <p>{footer.poweredByText}</p>}
          </div>
        </div>
      </footer>
    </div>
  );
}

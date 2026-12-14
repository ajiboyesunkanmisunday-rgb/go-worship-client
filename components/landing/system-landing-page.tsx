'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, ChevronDown } from 'lucide-react';
import { themeColours } from '@/lib/api/template-design';
import type { SiteContext } from '@/lib/api/bootstrap';
import { accountLink, headerLinks, routeToHref } from '@/lib/header-links';
import { NavLinks } from './nav-links';
import { LandingSections, NextSteps } from './landing-content';
import { ClosingInvitation } from './page-design';
import { PhoneMenu } from './phone-menu';
import { cn } from '@/lib/utils';
import { SiteFooter } from './site-footer';
import { designVars, TemplateFeatures, TemplateHero } from './template-sections';
import { brandInitials } from '@/lib/brand-asset';
import { pageColours, siteColourVars } from '@/lib/site-colours';
import { siteWords } from '@/lib/site-text';

export function SystemLandingPage({ context }: { context: SiteContext }) {
  const [scrolled, setScrolled] = useState(false);

  const design = context.design && context.design.layout !== 'classic' ? context.design : undefined;
  const { primary, accent } = themeColours(context.design, context.branding);
  const secondary = `color-mix(in srgb, ${primary} 60%, black)`;
  const logoUrl = context.branding?.logoUrl;
  const platformName = context.branding?.organizationName ?? context.displayName ?? 'Go Worship';
  const tagline = context.branding?.tagline;

  const landing = context.platformLanding;
  const say = siteWords(context.siteText, platformName);
  const links = headerLinks(context.navigation ?? [], say('header.contactLabel'));
  const account = accountLink(context, { create: say('header.createLabel') });

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const heroGradient = `linear-gradient(140deg, ${secondary} 0%, ${primary} 60%, ${primary}cc 100%)`;
  const primaryStyle = { background: primary };

  const heroTitle = landing?.hero?.title ?? say('intro.platformTitle');
  const heroEyebrow = landing?.hero?.eyebrow ?? say('intro.platformEyebrow');
  const heroDescription = landing?.hero?.description ?? say('intro.platformText');
  const features = landing?.features ?? [];
  const heroActions = landing?.actions ?? [];
  const nextSteps = landing?.nextSteps;
  const heroLinks = (
    <>
      <Link
        href="/auth/login"
        className="flex h-[56px] items-center gap-2 rounded-full bg-white px-8 text-[16px] font-bold transition-opacity hover:opacity-90"
        style={{ color: primary }}
      >
        {say('hero.signInLabel')}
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
    </>
  );

  return (
    <div
      className="min-h-screen bg-[var(--site-background,#fff)] font-sans antialiased"
      data-template-layout={design?.layout}
      style={{ ...(design && designVars(design, primary, accent)), ...siteColourVars(pageColours(context.design?.colours, context.branding)) }}
    >
      {/* Nav */}
      <nav
        className={cn(
          'fixed inset-x-0 top-0 z-50 transition-all duration-300',
          scrolled ? 'bg-[color-mix(in_srgb,var(--site-background,#fff)_95%,transparent)] shadow-sm backdrop-blur-md' : 'site-on-colour bg-transparent'
        )}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 py-4 sm:px-6 lg:px-10">
          <div className="flex items-center gap-3">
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
            <span
              className={cn(
                'text-[15px] font-bold tracking-tight transition-colors sm:text-[17px]',
                scrolled ? 'text-[color:var(--site-heading,#111)]' : 'text-white'
              )}
            >
              {platformName}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1 sm:gap-4">
            <NavLinks links={links} scrolled={scrolled} />
            {account && (
              <Link
                href={account.href}
                className={cn(
                  'hidden whitespace-nowrap text-[14px] font-semibold sm:block',
                  scrolled ? 'text-[color:var(--site-heading,#111)]' : 'text-white'
                )}
              >
                {account.label}
              </Link>
            )}
            <Link
              href="/auth/login"
              className={cn(
                'whitespace-nowrap rounded-full px-4 py-2 text-[14px] font-semibold transition-all sm:px-5',
                scrolled
                  ? 'text-white hover:opacity-90'
                  : 'bg-white/15 text-white backdrop-blur-sm hover:bg-white/25'
              )}
              style={scrolled ? primaryStyle : undefined}
            >
              {say('header.signInLabel')}
            </Link>
            <PhoneMenu
              links={account ? [...links, account] : links}
              className={scrolled ? 'text-[color:var(--site-heading,#111)]' : 'text-white'}
            />
          </div>
        </div>
      </nav>

      {/* Hero */}
      {design && context.templateText?.title ? (
        <TemplateHero
          layout={design.layout}
          text={context.templateText}
          title={context.templateText.title}
          tagline={tagline}
          photos={context.photos}
          logo={
            logoUrl && (
              <Image
                src={logoUrl}
                unoptimized
                alt=""
                width={64}
                height={64}
                className="mb-6 inline-block size-16 rounded-2xl object-contain"
              />
            )
          }
          actions={heroLinks}
          fullHeight
        />
      ) : (
        <section
          className="site-on-colour relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-6 pb-28 pt-32 text-center"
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
                unoptimized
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

            <h1 className="text-[34px] font-extrabold leading-tight tracking-tight text-white sm:text-[44px] lg:text-[68px]">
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
              {heroLinks}
            </div>
          </div>

          <div className="absolute bottom-10 flex flex-col items-center gap-1">
            <ChevronDown className="size-6 animate-bounce text-white/40" />
          </div>
        </section>
      )}

      {/* Features */}
      {features.length > 0 && (
        <section className="bg-[var(--tpl-band,#fafbff)] px-6 py-14 sm:py-24">
          <div className="mx-auto max-w-6xl">
            {landing?.detailsTitle && (
              <div className="mb-14 text-center">
                <span
                  className="inline-block rounded-full px-4 py-1.5 text-[13px] font-semibold"
                  style={{ background: `${primary}12`, color: primary }}
                >
                  {say('features.eyebrow')}
                </span>
                <h2 className="mt-4 text-[28px] font-extrabold text-[color:var(--site-heading,#111)] sm:text-[36px] lg:text-[44px]">
                  {landing.detailsTitle}
                </h2>
              </div>
            )}

            {design ? (
              <TemplateFeatures layout={design.layout} features={features} photo={context.photos?.detail} />
            ) : (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-2">
                {features.map(({ title, description }) => (
                  <div
                    key={title}
                    className="group rounded-2xl border border-[#eee] bg-[var(--site-surface,#fff)] p-7 shadow-sm transition-shadow hover:shadow-md"
                  >
                    <div
                      className="mb-4 inline-block size-2 rounded-full"
                      style={{ background: accent }}
                    />
                    <h3 className="text-[17px] font-bold text-[color:var(--site-heading,#111)]">{title}</h3>
                    <p className="mt-2 text-[14px] leading-relaxed text-[color:var(--site-text,#666)]">{description}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {context.landing && (
        <LandingSections content={context.landing} primary={primary} layout={design?.layout} photos={context.photos} />
      )}

      {design?.layout === 'horizon' && context.landing?.nextSteps ? (
        <ClosingInvitation invitation={context.landing.nextSteps} photo={context.photos?.detail} />
      ) : (
        nextSteps && <NextSteps nextSteps={nextSteps} primary={primary} accent={accent} />
      )}

      <SiteFooter context={context} />
    </div>
  );
}

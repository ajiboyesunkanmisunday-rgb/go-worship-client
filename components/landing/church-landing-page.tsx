'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, Calendar, MapPin, Clock, Users, Heart, ChevronDown } from 'lucide-react';
import { themeColours } from '@/lib/api/template-design';
import type { SiteContext } from '@/lib/api/bootstrap';
import { getPublicChurchEvents, type ChurchEvent } from '@/lib/api/church';
import { cn } from '@/lib/utils';
import { accountLink, headerLinks, headerMenu } from '@/lib/header-links';
import { NavLinks } from './nav-links';
import { HorizonGiving } from './horizon-sections';
import { LandingSections, NextSteps } from './landing-content';
import { ClosingInvitation } from './page-design';
import { PhoneMenu } from './phone-menu';
import { SiteFooter } from './site-footer';
import { designVars, TemplateFeatures, TemplateHero } from './template-sections';
import { brandInitials } from '@/lib/brand-asset';
import { pageColours, siteColourVars } from '@/lib/site-colours';
import { siteWords } from '@/lib/site-text';

function formatEventDate(startAt: string): string {
  const date = new Date(startAt);
  return Number.isNaN(date.getTime())
    ? ''
    : date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

function formatEventTime(startAt: string): string {
  const date = new Date(startAt);
  return Number.isNaN(date.getTime())
    ? ''
    : date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

export function ChurchLandingPage({ context }: { context: SiteContext }) {
  const [events, setEvents] = useState<ChurchEvent[]>([]);
  const [scrolled, setScrolled] = useState(false);

  const orgName = context.branding?.organizationName ?? context.displayName ?? 'Our Church';
  const logoUrl = context.branding?.logoUrl;
  const say = siteWords(context.siteText, orgName);
  const links = headerMenu(headerLinks(context.navigation ?? [], say('header.contactLabel')));
  const account = accountLink(context, { join: say('header.joinLabel') });
  const content = context.landing;
  const design = context.design && context.design.layout !== 'classic' ? context.design : undefined;
  const text = design && context.templateText?.title ? context.templateText : undefined;
  const { primary: primaryColor, accent } = themeColours(context.design, context.branding);
  const secondaryColor = `color-mix(in srgb, ${primaryColor} 60%, black)`;

  useEffect(() => {
    getPublicChurchEvents(0)
      .then((list) => setEvents(list.slice(0, 3)))
      // The page is complete without this section, so it is left out on failure.
      .catch(() => {});
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const gradientStyle = {
    background: `linear-gradient(135deg, ${primaryColor} 0%, ${secondaryColor} 100%)`,
  };

  const ctaStyle = {
    background: primaryColor,
  };

  const heroLinks = (
    <>
      <Link
        href="/auth/login"
        className="flex h-[56px] items-center gap-2 rounded-full bg-white px-8 text-[16px] font-semibold transition-opacity hover:opacity-90"
        style={{ color: primaryColor }}
      >
        {say('hero.signInLabel')}
        <ArrowRight className="size-5" />
      </Link>

      {account && (
        <Link
          href={account.href}
          className="flex h-[56px] items-center gap-2 rounded-full border-2 border-white/40 px-8 text-[16px] font-semibold text-white backdrop-blur-sm transition-colors hover:border-white hover:bg-white/10"
        >
          {say('hero.joinLabel')}
        </Link>
      )}

      {content?.actions.map((action) => (
        <Link
          key={`${action.route} ${action.label}`}
          href={action.route}
          className="flex h-[56px] items-center rounded-full border-2 border-white/40 px-8 text-[16px] font-semibold text-white backdrop-blur-sm transition-colors hover:border-white hover:bg-white/10"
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
      style={{ ...(design && designVars(design, primaryColor, accent)), ...siteColourVars(pageColours(context.design?.colours, context.branding)) }}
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
                alt={orgName}
                width={40}
                height={40}
                className="size-10 rounded-lg object-contain"
              />
            ) : (
              <div
                className="flex size-10 items-center justify-center rounded-lg text-[16px] font-bold text-white"
                style={ctaStyle}
              >
                {brandInitials(orgName)}
              </div>
            )}
            <span
              className={cn(
                'text-[15px] font-bold transition-colors sm:text-[17px]',
                scrolled ? 'text-[color:var(--site-heading,#111)]' : 'text-white'
              )}
            >
              {orgName}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1 sm:gap-4">
            <NavLinks links={links} scrolled={scrolled} />
            <Link
              href="/auth/login"
              className={cn(
                'hidden rounded-full px-5 py-2 text-[14px] font-medium transition-colors sm:block',
                scrolled
                  ? 'text-[color:var(--site-text,#333)] hover:bg-[#f5f5f5]'
                  : 'text-white/90 hover:bg-white/10'
              )}
            >
              {say('header.signInLabel')}
            </Link>
            {account && (
              <Link
                href={account.href}
                className="whitespace-nowrap rounded-full px-4 py-2 text-[14px] font-semibold text-white sm:px-5 transition-opacity hover:opacity-90"
                style={ctaStyle}
              >
                {account.label}
              </Link>
            )}
            <PhoneMenu
              links={[...links, { href: '/auth/login', label: say('header.signInLabel') }]}
              className={scrolled ? 'text-[color:var(--site-heading,#111)]' : 'text-white'}
            />
          </div>
        </div>
      </nav>

      {design && text?.title ? (
        <>
          <TemplateHero
            layout={design.layout}
            text={text}
            title={text.title}
            tagline={context.branding?.tagline}
            actions={heroLinks}
            photos={context.photos}
            fullHeight
          />
          {text.features.length > 0 && (
            <section className="bg-[var(--tpl-band,#fafbff)] px-6 py-14 sm:py-24">
              <div className="mx-auto max-w-6xl">
                {content?.detailsTitle && (
                  <h2 className="mb-12 text-center text-[28px] font-extrabold text-[color:var(--site-heading,#111)] sm:text-[36px] lg:text-[44px]">
                    {content.detailsTitle}
                  </h2>
                )}
                <TemplateFeatures layout={design.layout} features={text.features} photo={context.photos?.detail} />
              </div>
            </section>
          )}
        </>
      ) : (
        <>
          <section
            className="site-on-colour relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-6 pb-24 pt-32 text-center"
            style={gradientStyle}
          >
            {context.photos?.hero && (
              <Image src={context.photos.hero} alt="" fill unoptimized className="object-cover opacity-25" />
            )}

            {/* Decorative circles */}
            <div className="pointer-events-none absolute inset-0 overflow-hidden">
              <div className="absolute -left-32 -top-32 size-[500px] rounded-full bg-white/5" />
              <div className="absolute -bottom-48 -right-24 size-[600px] rounded-full bg-white/5" />
              <div className="absolute left-1/2 top-1/2 size-[800px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/[0.03]" />
            </div>

            {logoUrl && (
              <div className="relative mb-8">
                <div className="absolute inset-0 rounded-full bg-white/20 blur-xl" />
                <Image
                  src={logoUrl}
                  unoptimized
                  alt={orgName}
                  width={96}
                  height={96}
                  className="relative size-24 rounded-2xl object-contain shadow-2xl"
                />
              </div>
            )}

            <h1 className="relative mx-auto max-w-4xl text-[36px] font-extrabold leading-tight tracking-tight text-white sm:text-[48px] lg:text-[72px]">
              {context.templateText?.title ?? (
                <>
                  {say('intro.welcomeTitle')}<br />
                  <span className="text-white/90">{orgName}</span>
                </>
              )}
            </h1>

            <p className="relative mt-6 max-w-xl text-[18px] leading-relaxed text-white/80 lg:text-[20px]">
              {context.templateText?.description ?? say('intro.welcomeText')}
            </p>

            <div className="relative mt-10 flex flex-wrap items-center justify-center gap-4">
              {heroLinks}
            </div>

            {/* Scroll indicator */}
            {events.length > 0 && (
              <div className="absolute bottom-10 flex flex-col items-center gap-1">
                <ChevronDown className="size-6 animate-bounce text-white/60" />
              </div>
            )}
          </section>

          {/* Stats strip */}
          <section className="border-y border-[#f0f0f0] bg-[var(--site-background,#fff)]">
            <div className="mx-auto grid max-w-5xl grid-cols-2 divide-x divide-[#f0f0f0] lg:grid-cols-4">
              {[
                { icon: Users, id: 'community', label: say('highlights.communityLabel'), value: say('highlights.communityTitle') },
                { icon: Heart, id: 'worship', label: say('highlights.worshipLabel'), value: say('highlights.worshipTitle') },
                { icon: Calendar, id: 'events', label: say('highlights.eventsLabel'), value: say('highlights.eventsTitle') },
                { icon: MapPin, id: 'location', label: say('highlights.locationLabel'), value: say('highlights.locationTitle') },
              ].map(({ icon: Icon, id, label, value }) => (
                <div key={id} className="flex flex-col items-center gap-1 px-6 py-8 text-center">
                  <Icon className="size-6 text-[color:var(--site-text,#999)]" />
                  <p className="mt-1 text-[15px] font-semibold text-[color:var(--site-heading,#111)]">{value}</p>
                  <p className="text-[12px] text-[color:var(--site-text,#999)]">{label}</p>
                </div>
              ))}
            </div>
          </section>

          {context.templateText && context.templateText.features.length > 0 && (
            <section className="bg-[var(--tpl-band,#fafbff)] px-6 py-14 sm:py-24">
              <div className="mx-auto max-w-6xl">
                {content?.detailsTitle && (
                  <h2 className="mb-12 text-center text-[28px] font-extrabold text-[color:var(--site-heading,#111)] sm:text-[36px] lg:text-[44px]">
                    {content.detailsTitle}
                  </h2>
                )}
                <div style={designVars(context.design ?? { layout: 'classic' }, primaryColor, accent)}>
                  <TemplateFeatures layout="classic" features={context.templateText.features} />
                </div>
              </div>
            </section>
          )}
        </>
      )}

      {content && (
        <LandingSections content={content} primary={primaryColor} layout={design?.layout} photos={context.photos} />
      )}

      {/* Upcoming Events */}
      {events.length > 0 && (
        <section className="bg-[var(--tpl-band,#fafbff)] px-6 py-14 sm:py-24">
          <div className="mx-auto max-w-6xl">
            <div className="mb-12 text-center">
              <span
                className="inline-block rounded-full px-4 py-1.5 text-[13px] font-semibold"
                style={{ background: `${primaryColor}18`, color: primaryColor }}
              >
                {say('events.eyebrow')}
              </span>
              <h2 className="mt-4 text-[28px] font-extrabold text-[color:var(--site-heading,#111)] sm:text-[36px] lg:text-[44px]">
                {say('events.title')}
              </h2>
              <p className="mt-3 text-[16px] text-[color:var(--site-text,#666)]">
                {say('events.text')}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {events.map((ev) => {
                const date = formatEventDate(ev.startAt);
                const time = formatEventTime(ev.startAt);

                return (
                  <div
                    key={ev.id}
                    className="group overflow-hidden rounded-2xl border border-[#eee] bg-[var(--site-surface,#fff)] shadow-sm transition-shadow hover:shadow-md"
                  >
                    <div
                      className="flex h-48 items-center justify-center"
                      style={gradientStyle}
                    >
                      <Calendar className="size-12 text-white/60" />
                    </div>

                    <div className="p-5">
                      <h3 className="line-clamp-2 text-[17px] font-bold text-[color:var(--site-heading,#111)]">{ev.title}</h3>

                      <div className="mt-3 flex flex-col gap-1.5">
                        {date && (
                          <div className="flex items-center gap-2 text-[13px] text-[color:var(--site-text,#555)]">
                            <Calendar className="size-3.5 shrink-0" style={{ color: primaryColor }} />
                            {date}
                          </div>
                        )}
                        {time && (
                          <div className="flex items-center gap-2 text-[13px] text-[color:var(--site-text,#555)]">
                            <Clock className="size-3.5 shrink-0" style={{ color: primaryColor }} />
                            {time}
                          </div>
                        )}
                        {ev.location && (
                          <div className="flex items-center gap-2 text-[13px] text-[color:var(--site-text,#555)]">
                            <MapPin className="size-3.5 shrink-0" style={{ color: primaryColor }} />
                            <span className="line-clamp-1">{ev.location}</span>
                          </div>
                        )}
                      </div>

                      {ev.registrationRequired && (
                        <Link
                          href={`/auth/login?next=${encodeURIComponent(`/dashboard/events/${ev.id}/register`)}`}
                          className="mt-4 flex h-10 items-center justify-center rounded-[8px] text-[13px] font-semibold text-white transition-opacity hover:opacity-90"
                          style={ctaStyle}
                        >
                          {say('events.registerLabel')}
                        </Link>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {content?.nextSteps &&
        (design?.layout === 'horizon' ? (
          <ClosingInvitation invitation={content.nextSteps} photo={context.photos?.detail} />
        ) : (
          <NextSteps nextSteps={content.nextSteps} primary={primaryColor} accent={accent} />
        ))}

      {design?.layout === 'horizon' ? (
        <HorizonGiving say={say} />
      ) : (
        <section className="px-6 py-14 sm:py-24">
          <div
            className="site-on-colour relative mx-auto max-w-4xl overflow-hidden rounded-3xl px-8 py-16 text-center lg:px-16"
            style={gradientStyle}
          >
            <div className="pointer-events-none absolute inset-0 overflow-hidden">
              <div className="absolute -right-16 -top-16 size-64 rounded-full bg-white/10" />
              <div className="absolute -bottom-10 -left-10 size-48 rounded-full bg-white/10" />
            </div>

            <div className="relative">
              <span className="inline-flex size-16 items-center justify-center rounded-full bg-white/20">
                <Heart className="size-8 text-white" />
              </span>
              <h2 className="mt-5 text-[26px] font-extrabold text-white sm:text-[32px] lg:text-[40px]">
                {say('giving.title')}
              </h2>
              <p className="mt-4 text-[16px] text-white/80">
                {say('giving.text')}
              </p>
              <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
                <Link
                  href="/auth/login?next=/dashboard/givings/give"
                  className="flex h-[52px] items-center gap-2 rounded-full bg-white px-8 text-[15px] font-bold transition-opacity hover:opacity-90"
                  style={{ color: primaryColor }}
                >
                  {say('giving.label')}
                  <ArrowRight className="size-4" />
                </Link>
              </div>
            </div>
          </div>
        </section>
      )}

      <SiteFooter context={context} />
    </div>
  );
}

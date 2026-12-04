'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, ChevronDown, Users, Heart, BarChart2, Bell, CalendarDays, ShieldCheck } from 'lucide-react';
import type { SiteContext } from '@/lib/api/bootstrap';
import { cn } from '@/lib/utils';

const PLATFORM_BLUE = '#243f84';
const PLATFORM_BLUE_DARK = '#1a2f63';

const FEATURES = [
  {
    icon: Users,
    title: 'Member management',
    desc: 'Profiles, attendance, groups, and follow-up workflows for every person in your congregation.',
  },
  {
    icon: Heart,
    title: 'Giving & finance',
    desc: 'Online giving, recurring donations, campaign tracking, and real-time financial reports.',
  },
  {
    icon: CalendarDays,
    title: 'Events & campuses',
    desc: 'Multi-campus event scheduling, check-in, registrations, and attendance in one place.',
  },
  {
    icon: Bell,
    title: 'Communications',
    desc: 'Email and SMS campaigns, prayer requests, announcements — all from your dashboard.',
  },
  {
    icon: BarChart2,
    title: 'Analytics & insights',
    desc: 'Trend charts, growth dashboards, and engagement metrics to guide every ministry decision.',
  },
  {
    icon: ShieldCheck,
    title: 'Secure & compliant',
    desc: 'Role-based access, MFA, audit logs, and enterprise-grade security for your team.',
  },
];

export function SystemLandingPage({ context }: { context: SiteContext }) {
  const [scrolled, setScrolled] = useState(false);

  const primary = context.branding?.primaryColor ?? PLATFORM_BLUE;
  const secondary = context.branding?.secondaryColor ?? PLATFORM_BLUE_DARK;
  const accent = context.branding?.accentColor ?? '#f2ba44';
  const logoUrl = context.branding?.logoUrl;
  const platformName = context.branding?.organizationName ?? context.displayName ?? 'Go Worship';

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const heroGradient = `linear-gradient(140deg, ${secondary} 0%, ${primary} 60%, ${primary}cc 100%)`;
  const ctaStyle = { background: primary };
  const accentStyle = { color: accent };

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
                style={ctaStyle}
              >
                G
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

          <Link
            href="/auth/login"
            className={cn(
              'rounded-full px-5 py-2 text-[14px] font-semibold transition-all',
              scrolled
                ? 'bg-[#243f84] text-white hover:opacity-90'
                : 'bg-white/15 text-white backdrop-blur-sm hover:bg-white/25'
            )}
          >
            Sign in
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <section
        className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-6 pb-28 pt-32 text-center"
        style={{ background: heroGradient }}
      >
        {/* Geometric background shapes */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -left-40 -top-40 size-[600px] rounded-full bg-white/[0.04]" />
          <div className="absolute -bottom-60 -right-32 size-[700px] rounded-full bg-white/[0.04]" />
          <div className="absolute left-1/2 top-1/2 size-[900px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/[0.025]" />
          {/* Grid overlay */}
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
          <span
            className="mb-6 inline-block rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-[13px] font-medium text-white/90 backdrop-blur-sm"
            style={{ borderColor: `${accent}50`, color: accent }}
          >
            Church Management Platform
          </span>

          <h1 className="text-[48px] font-extrabold leading-tight tracking-tight text-white lg:text-[72px]">
            Ministry management,{' '}
            <span style={accentStyle}>reimagined.</span>
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-[18px] leading-relaxed text-white/75 lg:text-[20px]">
            Everything your church needs to grow — member care, giving, events, communications,
            and analytics — in one platform built for ministry.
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
          </div>
        </div>

        <div className="absolute bottom-10 flex flex-col items-center gap-1">
          <ChevronDown className="size-6 animate-bounce text-white/40" />
        </div>
      </section>

      {/* Features */}
      <section className="bg-[#fafbff] px-6 py-24">
        <div className="mx-auto max-w-6xl">
          <div className="mb-14 text-center">
            <span
              className="inline-block rounded-full px-4 py-1.5 text-[13px] font-semibold"
              style={{ background: `${primary}12`, color: primary }}
            >
              Platform capabilities
            </span>
            <h2 className="mt-4 text-[36px] font-extrabold text-[#111] lg:text-[44px]">
              Built for how churches work
            </h2>
            <p className="mt-3 text-[16px] text-[#666]">
              Every tool your team needs, designed around the rhythms of ministry.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map(({ icon: Icon, title, desc }) => (
              <div
                key={title}
                className="group rounded-2xl border border-[#eee] bg-white p-7 shadow-sm transition-shadow hover:shadow-md"
              >
                <span
                  className="flex size-11 items-center justify-center rounded-xl text-white"
                  style={ctaStyle}
                >
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <h3 className="mt-5 text-[17px] font-bold text-[#111]">{title}</h3>
                <p className="mt-2 text-[14px] leading-relaxed text-[#666]">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA strip */}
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
            <h2 className="text-[32px] font-extrabold text-white lg:text-[40px]">
              Ready to get started?
            </h2>
            <p className="mt-4 text-[16px] text-white/75">
              Sign in to access your {platformName} dashboard.
            </p>
            <div className="mt-8">
              <Link
                href="/auth/login"
                className="inline-flex h-[52px] items-center gap-2 rounded-full bg-white px-8 text-[15px] font-bold transition-opacity hover:opacity-90"
                style={{ color: primary }}
              >
                Sign in
                <ArrowRight className="size-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#f0f0f0] bg-white px-6 py-10">
        <div className="mx-auto flex max-w-7xl flex-col items-center gap-3 text-center">
          <div className="flex items-center gap-2">
            {logoUrl ? (
              <Image src={logoUrl} alt={platformName} width={24} height={24} className="size-6 rounded-md object-contain" />
            ) : (
              <div
                className="flex size-6 items-center justify-center rounded-md text-[11px] font-bold text-white"
                style={ctaStyle}
              >
                G
              </div>
            )}
            <span className="text-[14px] font-bold text-[#111]">{platformName}</span>
          </div>
          <p className="text-[13px] text-[#999]">
            © {new Date().getFullYear()} {platformName}. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}

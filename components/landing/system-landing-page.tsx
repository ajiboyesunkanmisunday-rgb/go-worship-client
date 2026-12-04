'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import { ChevronRight, LayoutDashboard, Users, DollarSign, Radio } from 'lucide-react';
import { cn } from '@/lib/utils';

const FEATURES = [
  {
    icon: LayoutDashboard,
    title: 'Multi-Church Dashboard',
    description: 'Manage every congregation from a single platform view — tenants, campuses, and memberships in one place.',
  },
  {
    icon: Users,
    title: 'Member Management',
    description: 'Onboard members, assign roles, and track engagement across all your churches and campuses.',
  },
  {
    icon: DollarSign,
    title: 'Giving & Finance',
    description: 'Collect tithes and offerings online, generate reports, and track giving trends across your network.',
  },
  {
    icon: Radio,
    title: 'Sermon Broadcasting',
    description: 'Stream and archive sermons, share content with your congregation wherever they are.',
  },
];

export function SystemLandingPage() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const centralAuthHost =
    process.env.NEXT_PUBLIC_CENTRAL_AUTH_HOST ?? 'auth.go-worship.com';
  const signInHref = `https://${centralAuthHost}/system/login`;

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
            <Image
              src="/auth/infinity-blue.svg"
              alt="Go Worship"
              width={48}
              height={16}
              className="h-[16px] w-[48px]"
            />
            <span
              className={cn(
                'text-lg font-bold tracking-tight transition-colors',
                scrolled ? 'text-gray-900' : 'text-white'
              )}
            >
              Go Worship
            </span>
          </div>
          <a
            href={signInHref}
            className={cn(
              'rounded-lg px-5 py-2 text-sm font-semibold transition-all',
              scrolled
                ? 'bg-blue-700 text-white hover:bg-blue-800'
                : 'bg-white/15 text-white ring-1 ring-white/40 hover:bg-white/25'
            )}
          >
            Sign in
          </a>
        </div>
      </nav>

      {/* Hero */}
      <section
        className="relative flex min-h-screen flex-col items-center justify-center px-6 text-center"
        style={{ background: 'linear-gradient(135deg, #1A3FA8 0%, #1e40af 60%, #2563eb 100%)' }}
      >
        <div className="relative z-10 mx-auto max-w-3xl">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm font-medium text-white/90 ring-1 ring-white/20">
            Church administration platform
          </div>
          <h1 className="mb-6 text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl">
            Run your church&nbsp;
            <span className="text-blue-200">the right way</span>
          </h1>
          <p className="mx-auto mb-10 max-w-xl text-lg font-light text-blue-100">
            Everything you need to manage members, finances, sermons and giving — in one platform built for modern churches.
          </p>
          <div className="flex flex-col items-center gap-4 sm:flex-row sm:justify-center">
            <a
              href={signInHref}
              className="inline-flex h-14 items-center gap-2 rounded-xl bg-white px-8 text-base font-semibold text-blue-800 shadow-lg transition hover:bg-blue-50"
            >
              Sign in to your account
              <ChevronRight className="size-5" />
            </a>
          </div>
        </div>

        {/* Scroll cue */}
        <div className="absolute bottom-10 left-1/2 -translate-x-1/2 animate-bounce text-white/60">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="6 9 12 15 18 9" />
          </svg>
        </div>
      </section>

      {/* Features */}
      <section className="bg-gray-50 py-24">
        <div className="mx-auto max-w-7xl px-6 lg:px-10">
          <div className="mb-14 text-center">
            <h2 className="text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
              Everything your church needs
            </h2>
            <p className="mt-4 text-gray-500">
              Purpose-built tools so you can focus on ministry, not administration.
            </p>
          </div>
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map(({ icon: Icon, title, description }) => (
              <div
                key={title}
                className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-gray-100"
              >
                <div className="mb-4 inline-flex size-10 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                  <Icon className="size-5" />
                </div>
                <h3 className="mb-2 text-base font-semibold text-gray-900">{title}</h3>
                <p className="text-sm leading-relaxed text-gray-500">{description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="bg-blue-700 py-20 text-center">
        <div className="mx-auto max-w-2xl px-6">
          <h2 className="mb-4 text-3xl font-bold text-white">Ready to get started?</h2>
          <p className="mb-8 text-blue-200">
            Sign in to your Go Worship account and manage your church from anywhere.
          </p>
          <a
            href={signInHref}
            className="inline-flex h-14 items-center gap-2 rounded-xl bg-white px-8 text-base font-semibold text-blue-800 shadow transition hover:bg-blue-50"
          >
            Sign in now
            <ChevronRight className="size-5" />
          </a>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 py-10 text-center text-sm text-gray-500">
        <p>© {new Date().getFullYear()} Go Worship. All rights reserved.</p>
        <div className="mt-3 flex justify-center gap-6">
          <a href={signInHref} className="hover:text-gray-300">
            Administrator sign in
          </a>
        </div>
      </footer>
    </div>
  );
}

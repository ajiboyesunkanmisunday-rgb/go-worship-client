'use client';

import { useState } from 'react';
import Link from 'next/link';
import { cn } from '@/lib/utils';
import { UnavailableNotice } from '@/components/shared/unavailable-notice';

const TABS = [
  'General',
  'Payments',
  'Email',
  'SMS',
  'Security',
  'System Health',
] as const;
type Tab = (typeof TABS)[number];

/** A setting that has its own screen. */
function SettingsLink({ title, text, href, action }: { title: string; text: string; href: string; action: string }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-[14px] border border-[#eee] p-6">
      <div>
        <h2 className="text-[16px] font-bold">{title}</h2>
        <p className="mt-0.5 text-[13px] text-brand-gray-500">{text}</p>
      </div>
      <Link
        href={href}
        className="flex h-[40px] items-center rounded-[8px] bg-brand-blue px-4 text-[13px] font-medium text-white hover:opacity-90"
      >
        {action}
      </Link>
    </div>
  );
}

export function SystemSettings() {
  const [tab, setTab] = useState<Tab>('General');

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-[26px] font-bold lg:text-[32px]">Settings</h1>
        <p className="text-[14px] text-brand-gray-500">
          Configure platform settings and integrations
        </p>
      </div>

      <div className="flex flex-wrap gap-1 rounded-full bg-[#f6f8fb] p-1 text-[13px] w-fit">
        {TABS.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={cn(
              'rounded-full px-5 py-2 transition-colors',
              tab === t
                ? 'bg-white font-medium text-brand-blue shadow-sm'
                : 'text-brand-gray-500'
            )}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === 'General' && (
        <SettingsLink
          title="Platform Branding"
          text="The platform name, support email, web address, tagline, colors, fonts and images."
          href="/system/branding"
          action="Open branding"
        />
      )}

      {tab === 'Payments' && (
        <SettingsLink
          title="Payment Gateways"
          text="Providers, platform defaults and the payment environment are managed per environment."
          href="/system/payment-gateways"
          action="Manage gateways"
        />
      )}

      {tab === 'Security' && (
        <div className="flex flex-col gap-5">
          <SettingsLink
            title="MFA & security"
            text="How you verify your own sign-in."
            href="/system/mfa-security"
            action="Open MFA & security"
          />
          <SettingsLink
            title="Password policy"
            text="The password rules, and changing your password."
            href="/system/password-policy"
            action="Open password policy"
          />
        </div>
      )}

      {tab === 'Email' && (
        <UnavailableNotice title="Email provider settings are not available here">
          The email provider is set up on the server and cannot be viewed or changed from this page.
        </UnavailableNotice>
      )}

      {tab === 'SMS' && (
        <UnavailableNotice title="SMS provider settings are not available here">
          The SMS provider is set up on the server and cannot be viewed or changed from this page.
        </UnavailableNotice>
      )}

      {tab === 'System Health' && (
        <UnavailableNotice title="System health is not available">
          The platform does not report the status of its services to this page.
        </UnavailableNotice>
      )}
    </div>
  );
}

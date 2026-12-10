'use client';

import Link from 'next/link';
import { Fingerprint } from 'lucide-react';

export default function MfaSecurityPage() {
  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-start gap-4">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-[10px] bg-brand-blue/10">
          <Fingerprint className="size-5 text-brand-blue" />
        </span>
        <div>
          <h1 className="text-[26px] font-bold lg:text-[32px]">MFA & security</h1>
          <p className="mt-1 text-[14px] text-brand-gray-500">
            Platform-wide multi-factor authentication requirements and security policies.
          </p>
        </div>
      </div>

      <div className="rounded-[14px] bg-white p-10 text-center">
        <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-brand-blue/10">
          <Fingerprint className="size-7 text-brand-blue/60" />
        </div>
        <h2 className="mt-4 text-[16px] font-semibold text-[#1a1a1a]">Not yet available</h2>
        <p className="mt-2 mx-auto max-w-sm text-[13px] leading-relaxed text-brand-gray-500">
          System-level MFA policy management will be available once the backend security policy
          API is released. Platform-wide enforcement rules will be configured here.
        </p>
        <div className="mt-5">
          <Link
            href="/system/settings"
            className="inline-flex h-[38px] items-center rounded-[8px] border border-[#ddd] px-4 text-[13px] font-medium text-brand-gray-500 hover:border-brand-blue hover:text-brand-blue"
          >
            Go to Settings
          </Link>
        </div>
      </div>
    </div>
  );
}

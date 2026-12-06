'use client';

import { Fingerprint } from 'lucide-react';

export default function MfaSecurityPage() {
  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-start gap-4">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-[10px] bg-[#e9f0ff]">
          <Fingerprint className="size-5 text-brand-blue" />
        </span>
        <div>
          <h1 className="text-[26px] font-bold lg:text-[32px]">MFA & security</h1>
          <p className="mt-1 text-[14px] text-brand-gray-500">
            Configure multi-factor authentication requirements and security policies.
          </p>
        </div>
      </div>

      <div className="rounded-[14px] bg-white p-6">
        <p className="py-8 text-center text-[13px] text-brand-gray-500">
          No MFA configuration available.
        </p>
      </div>
    </div>
  );
}

'use client';

import { Fingerprint } from 'lucide-react';
import { MfaManager } from '@/components/shared/mfa-manager';

export default function MfaSecurityPage() {
  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-start gap-4">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-[10px] bg-brand-blue/10">
          <Fingerprint className="size-5 text-brand-blue" />
        </span>
        <div>
          <h1 className="text-[26px] font-bold lg:text-[32px]">MFA &amp; security</h1>
          <p className="mt-1 text-[14px] text-brand-gray-500">
            Manage how you verify your own sign-in. Platform-wide requirements cannot be edited here yet.
          </p>
        </div>
      </div>

      <MfaManager />
    </div>
  );
}

'use client';

import { Lock } from 'lucide-react';
import { ChangePasswordCard } from '@/components/shared/change-password-card';

export default function PasswordPolicyPage() {
  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-start gap-4">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-[10px] bg-brand-blue/10">
          <Lock className="size-5 text-brand-blue" />
        </span>
        <div>
          <h1 className="text-[26px] font-bold lg:text-[32px]">Password policy</h1>
          <p className="mt-1 text-[14px] text-brand-gray-500">
            Change your own password. Platform-wide password rules cannot be edited here yet.
          </p>
        </div>
      </div>

      <ChangePasswordCard />
    </div>
  );
}

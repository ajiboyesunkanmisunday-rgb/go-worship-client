'use client';

import { Banknote } from 'lucide-react';

export default function SettlementsPage() {
  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-start gap-4">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-[10px] bg-brand-blue/10">
          <Banknote className="size-5 text-brand-blue" />
        </span>
        <div>
          <h1 className="text-[26px] font-bold lg:text-[32px]">Settlements</h1>
          <p className="mt-1 text-[14px] text-brand-gray-500">
            Review and manage payment settlement records across tenants.
          </p>
        </div>
      </div>

      <div className="rounded-[14px] bg-white p-10 text-center">
        <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-brand-blue/10">
          <Banknote className="size-7 text-brand-blue/60" />
        </div>
        <h2 className="mt-4 text-[16px] font-semibold text-[#1a1a1a]">Not yet available</h2>
        <p className="mt-2 mx-auto max-w-sm text-[13px] leading-relaxed text-brand-gray-500">
          Settlement management will be available once the backend settlements API is released.
          Payout records and settlement history across all tenants will appear here.
        </p>
      </div>
    </div>
  );
}

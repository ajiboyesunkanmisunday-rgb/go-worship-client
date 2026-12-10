'use client';

import { AllGivings } from '@/components/givings/all-givings';
import { GivingsChart } from '@/components/givings/givings-chart';
import { cn } from '@/lib/utils';
import { Suspense } from 'react';
import Link from 'next/link';

export default function GivingsPage() {
  return (
    <div className="w-full flex flex-col justify-start items-start gap-10">
      <div
        className={cn(
          'w-full flex flex-col md:flex-row gap-6 justify-between items-start md:items-center'
        )}
      >
        <div className="flex flex-col justify-start items-start gap-4">
          <h1 className="text-[20px] md:text-[32px] leading-[100%] tracking-[0%] font-bold">
            My Giving
          </h1>
          <p className="w-full md:max-w-[300px] lg:max-w-[455px] font-light leading-[150%] tracking-[0%] text-[16px] text-brand-gray-500">
            Here are the statistics of all your giving to the church
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href="/dashboard/givings/contributions"
            className="flex h-9 items-center rounded-full border border-brand-blue px-5 text-[13px] font-medium text-brand-blue no-underline hover:bg-[#f4f7ff]"
          >
            Contribution details
          </Link>
          <Link
            href="/dashboard/givings/history"
            className="flex h-9 items-center rounded-full border border-brand-blue px-5 text-[13px] font-medium text-brand-blue no-underline hover:bg-[#f4f7ff]"
          >
            Contribution history
          </Link>
          <Link
            href="/dashboard/givings/recurring"
            className="flex h-9 items-center rounded-full border border-brand-blue px-5 text-[13px] font-medium text-brand-blue no-underline hover:bg-[#f4f7ff]"
          >
            Recurring giving
          </Link>
        </div>
      </div>

      <Suspense fallback={null}>
        <GivingsChart />
      </Suspense>

      <Suspense fallback={null}>
        <AllGivings />
      </Suspense>
    </div>
  );
}

'use client';

import { Globe } from 'lucide-react';

export default function SystemEnquiriesPage() {
  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-start gap-4">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-[10px] bg-[#e9f0ff]">
          <Globe className="size-5 text-brand-blue" />
        </span>
        <div>
          <h1 className="text-[26px] font-bold lg:text-[32px]">Website enquiries</h1>
          <p className="mt-1 text-[14px] text-brand-gray-500">
            Contact form submissions from tenant websites.
          </p>
        </div>
      </div>

      <div className="rounded-[14px] bg-white p-10 text-center">
        <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-[#f0f4ff]">
          <Globe className="size-7 text-brand-blue/60" />
        </div>
        <h2 className="mt-4 text-[16px] font-semibold text-[#1a1a1a]">Not yet available</h2>
        <p className="mt-2 mx-auto max-w-sm text-[13px] leading-relaxed text-brand-gray-500">
          Website enquiry management will be available once the backend enquiry API is released.
          Contact form submissions from tenant websites will appear here.
        </p>
      </div>
    </div>
  );
}

'use client';

import { Megaphone } from 'lucide-react';

export default function SystemAnnouncementsPage() {
  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-start gap-4">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-[10px] bg-[#e9f0ff]">
          <Megaphone className="size-5 text-brand-blue" />
        </span>
        <div>
          <h1 className="text-[26px] font-bold lg:text-[32px]">Announcements</h1>
          <p className="mt-1 text-[14px] text-brand-gray-500">
            Platform-wide announcements for tenants and users.
          </p>
        </div>
      </div>

      <div className="rounded-[14px] bg-white p-6">
        <p className="py-10 text-center text-[13px] text-brand-gray-400">Nothing here yet.</p>
      </div>
    </div>
  );
}

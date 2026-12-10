'use client';

import Link from 'next/link';
import { STAFF_ITEMS } from '@/components/ministry/staff-nav';
import { getProfile } from '@/lib/api/auth';
import { useLoad } from '@/lib/api/use-load';
import { staffPages } from '@/lib/church-access';

export function StaffOverview({ roles }: { roles: string[] }) {
  const profile = useLoad(getProfile);
  const name = profile.data?.firstName;
  const allowed = staffPages(roles);

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-[26px] font-bold lg:text-[32px]">{name ? `Hello, ${name}` : 'Hello'}</h1>
        <p className="mt-1 text-[14px] text-brand-gray-500">What you can do with your church staff account.</p>
      </div>
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {STAFF_ITEMS.filter((item) => item.summary && allowed.includes(item.href)).map((item) => (
          <li key={item.href}>
            <Link
              href={item.href}
              className="flex h-full items-start gap-3 rounded-[14px] bg-white p-5 transition-colors hover:bg-[#f4f7ff]"
            >
              <item.icon className="mt-0.5 size-5 shrink-0 text-brand-blue" />
              <span>
                <span className="block text-[15px] font-semibold">{item.label}</span>
                <span className="mt-1 block text-[13px] text-brand-gray-500">{item.summary}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

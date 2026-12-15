'use client';

import { useSiteContext } from '@/lib/site-context';

/** Shown on the platform's address, where only the Go Worship team signs in. */
export function ChurchAccountHint({ action, who = 'Church member or staff' }: { action: string; who?: string }) {
  const { context } = useSiteContext();
  if (context?.contextType !== 'SYSTEM_OWNER') return null;

  return (
    <p className="text-center text-[14px] font-light text-brand-gray-500">
      {who}? {action} on your church&apos;s own web address, such as yourchurch.go-worship.com.
    </p>
  );
}

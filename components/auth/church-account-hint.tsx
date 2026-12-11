'use client';

import { useSiteContext } from '@/lib/site-context';

/** Shown on the platform's address, where the API cannot find a church's accounts. */
export function ChurchAccountHint({ action }: { action: string }) {
  const { context } = useSiteContext();
  if (context?.contextType !== 'SYSTEM_OWNER') return null;

  return (
    <p className="text-center text-[14px] font-light text-brand-gray-500">
      Church account? {action} on your church&apos;s own web address, such as yourchurch.go-worship.com.
    </p>
  );
}

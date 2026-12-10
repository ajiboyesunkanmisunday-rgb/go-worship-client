'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { SITE_CHANGED_EVENT } from '@/lib/api/site-changed';

/** Reloads the server-rendered colours and wording as soon as they are saved. */
export function RefreshOnSiteChange() {
  const router = useRouter();

  useEffect(() => {
    const refresh = () => router.refresh();
    window.addEventListener(SITE_CHANGED_EVENT, refresh);
    return () => window.removeEventListener(SITE_CHANGED_EVENT, refresh);
  }, [router]);

  return null;
}

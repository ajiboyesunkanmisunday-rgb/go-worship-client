'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';

/** Explains the failed panels on a page when the API refuses the signed-in role. */
export function NoAccessNotice() {
  const pathname = usePathname();
  const [refusedOn, setRefusedOn] = useState<string>();

  useEffect(() => {
    const onForbidden = () => setRefusedOn(window.location.pathname);
    window.addEventListener('gw:forbidden', onForbidden);
    return () => window.removeEventListener('gw:forbidden', onForbidden);
  }, []);

  if (refusedOn !== pathname) return null;

  return (
    <p
      role="status"
      className="mb-4 rounded-[12px] border border-amber-200 bg-amber-50 px-4 py-3 text-[13px] text-amber-900"
    >
      Your role does not include access to some of this page. A super administrator can change your role.
    </p>
  );
}

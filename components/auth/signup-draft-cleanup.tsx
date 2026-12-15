'use client';

import { useEffect } from 'react';

/** Forgets the half-filled account details when the visitor leaves the sign-up pages. */
export function SignupDraftCleanup({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    return () => {
      sessionStorage.removeItem('signup-account-details');
    };
  }, []);

  return <>{children}</>;
}

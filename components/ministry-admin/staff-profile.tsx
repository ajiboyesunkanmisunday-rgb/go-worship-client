'use client';

import { AccountProfile } from '@/components/profile/account-profile';

export function StaffProfile({ defaultRole }: { defaultRole: string }) {
  return <AccountProfile fallbackRole={defaultRole} withChurch />;
}

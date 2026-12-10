'use client';

import { useState } from 'react';
import { PersonalInfo } from '@/components/profile/personal-info';
import { ProfileActions } from '@/components/profile/profile-actions';
import { ProfileImageSection } from '@/components/profile/profile-image';
import { SecurityLogin } from '@/components/profile/security-login';
import { LoadError } from '@/components/shared/load-error';
import { getProfile } from '@/lib/api/auth';
import { getTenantBranding } from '@/lib/api/tenant';
import { useLoad } from '@/lib/api/use-load';
import type { UserProfile } from '@/types/user';
import { LoadingCard } from './loading-card';

async function loadStaffProfile() {
  const [profile, branding] = await Promise.all([getProfile(), getTenantBranding().catch(() => null)]);
  if (!profile) throw new Error('The profile response was empty.');
  return { profile, church: branding?.organizationName ?? '' };
}

function ProfileDetails({ initial }: { initial: UserProfile }) {
  const [user, setUser] = useState(initial);

  return (
    <>
      <ProfileImageSection user={user} />
      <PersonalInfo user={user} onUpdated={(updated) => setUser((prev) => ({ ...prev, ...updated }))} />
    </>
  );
}

export function StaffProfile({ defaultRole }: { defaultRole: string }) {
  const { data, failed, reload } = useLoad(loadStaffProfile);

  return (
    <div className="flex w-full flex-col items-start gap-8">
      <h1 className="text-[26px] leading-[100%] font-bold lg:text-[32px]">
        Profile
      </h1>

      {failed ? (
        <LoadError message="Your profile could not be loaded." onRetry={reload} />
      ) : !data ? (
        <LoadingCard label="Loading your profile…" />
      ) : (
        <ProfileDetails
          initial={{
            id: data.profile.id ?? 'me',
            firstName: data.profile.firstName ?? '',
            lastName: data.profile.lastName ?? '',
            email: data.profile.email ?? '',
            phoneNumber: data.profile.mobilePhone ?? '',
            church: data.church,
            gender: '',
            location: '',
            role: defaultRole,
            profileImage: data.profile.avatarUrl,
          }}
        />
      )}

      <SecurityLogin />
      <ProfileActions />
    </div>
  );
}

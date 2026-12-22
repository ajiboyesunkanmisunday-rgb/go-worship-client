'use client';

import { Building2, Camera, Mail } from 'lucide-react';
import { useCallback, useRef, useState } from 'react';
import { AccountAvatar } from '@/components/profile/account-avatar';
import { PersonalInfo } from '@/components/profile/personal-info';
import { ProfileActions } from '@/components/profile/profile-actions';
import { SecurityLogin } from '@/components/profile/security-login';
import { useProfilePhoto } from '@/components/profile/use-profile-photo';
import { LoadError } from '@/components/shared/load-error';
import { LoadingCard } from '@/components/ministry-admin/loading-card';
import { Button } from '@/components/ui/button';
import { getProfile, getSessionRoles } from '@/lib/api/auth';
import { roleLabel, staffRoleLabel } from '@/lib/api/staff-labels';
import { getTenantBranding } from '@/lib/api/tenant';
import { useLoad } from '@/lib/api/use-load';
import { initialsOf, PHOTO_HINT } from '@/lib/profile-photo';
import type { UserProfile } from '@/types/user';

type Loaded = { user: UserProfile };

/** The role to show: the platform role the account holds, else the label the portal gives. */
function shownRole(codes: string[], fallback: string): string {
  const plain = codes.map((code) => code.replace(/^ROLE_/, ''));
  return plain.some((code) => roleLabel(code) !== code) ? staffRoleLabel(plain, '') : fallback;
}

async function loadAccount(fallbackRole: string, withChurch: boolean): Promise<Loaded> {
  const [profile, codes, branding] = await Promise.all([
    getProfile(),
    getSessionRoles().catch(() => [] as string[]),
    withChurch ? getTenantBranding().catch(() => null) : Promise.resolve(null),
  ]);
  if (!profile) throw new Error('The profile response was empty.');
  return {
    user: {
      id: profile.id ?? 'me',
      firstName: profile.firstName ?? '',
      lastName: profile.lastName ?? '',
      email: profile.email ?? '',
      phoneNumber: profile.mobilePhone ?? '',
      church: branding?.organizationName ?? '',
      gender: '',
      location: '',
      role: shownRole(codes, fallbackRole),
      profileImage: profile.avatarUrl,
    },
  };
}

function ProfileHero({ user }: { user: UserProfile }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const { photo, selected, uploading, choose, cancel, save } = useProfilePhoto(user.profileImage);
  const name = [user.firstName, user.lastName].filter(Boolean).join(' ') || user.email;

  return (
    <section className="surface w-full overflow-hidden !p-0">
      <div className="relative h-36 overflow-hidden bg-gradient-to-br from-brand-navy via-brand-navy to-brand-blue sm:h-44">
        <span aria-hidden="true" className="absolute -right-12 -top-20 size-64 rounded-full bg-white/10" />
        <span aria-hidden="true" className="absolute -bottom-24 left-1/3 size-56 rounded-full bg-white/5" />
        <span aria-hidden="true" className="absolute -left-10 top-6 size-28 rounded-full border border-white/15" />
      </div>

      <div className="px-6 pb-7 sm:px-10">
        <div className="-mt-14 flex flex-col gap-5 sm:-mt-16 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:gap-6">
            <div className="relative w-fit">
              <AccountAvatar
                url={photo}
                initials={initialsOf(name)}
                name={name}
                className="size-28 bg-[#e8edfb] text-[34px] font-bold text-brand-blue shadow-[0_8px_24px_rgba(20,30,80,0.18)] ring-4 ring-white sm:size-32"
              />
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                aria-label="Change profile photo"
                className="absolute bottom-1 right-1 flex size-9 items-center justify-center rounded-full bg-brand-blue text-white shadow-md ring-2 ring-white transition-colors hover:bg-brand-blue/90"
              >
                <Camera className="size-4" aria-hidden="true" />
              </button>
              <input
                ref={inputRef}
                type="file"
                className="hidden"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={(e) => {
                  choose(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
            </div>

            <div className="flex min-w-0 flex-col gap-2 sm:pb-1">
              <h2 className="break-words text-section-title sm:truncate">{name}</h2>
              <div className="flex flex-wrap items-center gap-2 text-[13px]">
                {user.role && (
                  <span className="rounded-full bg-brand-blue/10 px-3 py-1 font-semibold text-brand-blue">{user.role}</span>
                )}
                {user.church && (
                  <span className="flex items-center gap-1.5 text-brand-gray-500">
                    <Building2 className="size-3.5" aria-hidden="true" />
                    {user.church}
                  </span>
                )}
                {user.email && (
                  <span className="flex min-w-0 items-center gap-1.5 text-brand-gray-500">
                    <Mail className="size-3.5 shrink-0" aria-hidden="true" />
                    <span className="truncate">{user.email}</span>
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:pb-1">
            {selected ? (
              <>
                <Button type="button" variant="outline" size="sm" disabled={uploading} onClick={cancel}>
                  Cancel
                </Button>
                <Button type="button" size="sm" disabled={uploading} onClick={() => void save()}>
                  {uploading ? 'Saving…' : 'Save photo'}
                </Button>
              </>
            ) : (
              <Button type="button" variant="outline" size="sm" onClick={() => inputRef.current?.click()}>
                <Camera aria-hidden="true" />
                Change photo
              </Button>
            )}
          </div>
        </div>

        <p className="mt-4 text-[12px] text-brand-gray-500" role="status">
          {selected ? 'This is how your photo will look. Save it to keep it.' : PHOTO_HINT}
        </p>
      </div>
    </section>
  );
}

function ProfileDetails({ initial }: { initial: UserProfile }) {
  const [user, setUser] = useState(initial);

  return (
    <>
      <ProfileHero user={user} />
      <PersonalInfo user={user} onUpdated={(updated) => setUser((prev) => ({ ...prev, ...updated }))} />
    </>
  );
}

/** The signed-in person's own page: photo, details, sign-in security and sign out. */
export function AccountProfile({ fallbackRole, withChurch = false }: { fallbackRole: string; withChurch?: boolean }) {
  const load = useCallback(() => loadAccount(fallbackRole, withChurch), [fallbackRole, withChurch]);
  const { data, failed, reload } = useLoad(load);

  return (
    <div className="flex w-full max-w-[1100px] flex-col items-start gap-8">
      <h1 className="text-page-title">Profile</h1>

      {failed ? (
        <LoadError message="Your profile could not be loaded." onRetry={reload} />
      ) : !data ? (
        <LoadingCard label="Loading your profile…" />
      ) : (
        <ProfileDetails initial={data.user} />
      )}

      <SecurityLogin />
      <ProfileActions />
    </div>
  );
}

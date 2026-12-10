'use client';
import { PersonalInfo } from '@/components/profile/personal-info';
import { ProfileActions } from '@/components/profile/profile-actions';
import { ProfileImageSection } from '@/components/profile/profile-image';
import { SecurityLogin } from '@/components/profile/security-login';
import { LoadError } from '@/components/shared/load-error';
import { cn } from '@/lib/utils';
import { UserProfile } from '@/types/user';
import { getProfile, listSessions, revokeSession } from '@/lib/api/auth';
import { useLoad } from '@/lib/api/use-load';
import { useState } from 'react';
import { toast } from 'sonner';

async function loadMemberProfile(): Promise<UserProfile> {
  const p = await getProfile();
  return {
    id: p.id ?? 'me',
    profileImage: p.avatarUrl,
    firstName: p.firstName ?? '',
    lastName: p.lastName ?? '',
    email: p.email ?? '',
    phoneNumber: p.mobilePhone ?? '',
    church: '',
    gender: '',
    location: '',
    role: '',
  };
}

async function loadSessions() {
  const sessions = await listSessions();
  if (!Array.isArray(sessions)) throw new Error('Unexpected sessions response.');
  return sessions;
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

export default function ProfilePage() {
  const profile = useLoad(loadMemberProfile);
  const sessions = useLoad(loadSessions);
  const [revokingId, setRevokingId] = useState<string | null>(null);

  function handleRevoke(id: string) {
    setRevokingId(id);
    revokeSession(id)
      .then(sessions.reload)
      .catch(() => toast.error('That session could not be signed out. It is still active.'))
      .finally(() => setRevokingId(null));
  }

  return (
    <div
      className={cn('w-full flex flex-col justify-start items-start gap-8')}
    >
      <div className="w-full flex flex-col justify-self-start items-start gap-3">
        <h1 className="text-[26px] lg:text-[32px] leading-[100%] tracking-[0%] font-bold">
          My Profile
        </h1>
        <p className="font-poppins font-light text-[15px] text-brand-gray-500">
          Manage your personal details, security, and sign-in settings.
        </p>
      </div>

      {profile.failed ? (
        <LoadError message="Your profile could not be loaded." onRetry={profile.reload} />
      ) : profile.data ? (
        <ProfileDetails initial={profile.data} />
      ) : (
        <p className="text-[13px] text-brand-gray-500">Loading your profile…</p>
      )}
      <SecurityLogin />

      <div className="w-full rounded-[12.68px] bg-[#FBFBFB] p-6 md:p-10 lg:px-[55px] lg:py-[28px]">
        <h2 className="font-semibold text-[18px] text-brand-blue">Active Sessions</h2>
        {sessions.failed ? (
          <LoadError
            className="mt-3"
            message="Your active sessions could not be loaded."
            onRetry={sessions.reload}
          />
        ) : !sessions.data ? (
          <p className="mt-2 text-[13px] text-brand-gray-500">Loading your sessions…</p>
        ) : sessions.data.length === 0 ? (
          <p className="mt-2 text-[13px] text-brand-gray-500">No active sessions to show.</p>
        ) : (
          <div className="mt-4 flex flex-col gap-3">
            {sessions.data.map((s) => {
              const id = s.id ?? s.sessionId ?? '';
              return (
                <div key={id} className="flex items-center justify-between rounded-[8px] border border-[#e8e8e8] bg-white px-4 py-3">
                  <div className="flex flex-col gap-0.5">
                    <div className="flex items-center gap-2">
                      <span className="text-[14px] font-medium text-[#1a1a1a]">
                        {s.deviceInfo || 'Unknown device'}
                      </span>
                      {s.current && (
                        <span className="rounded-full bg-[#e7f7ee] px-2 py-0.5 text-[11px] font-medium text-[#34a853]">
                          This device
                        </span>
                      )}
                    </div>
                    <span className="text-[12px] text-brand-gray-500">
                      {s.ipAddress ? `${s.ipAddress} · ` : ''}
                      {s.lastActive ? `Last active ${s.lastActive}` : s.createdAt ? `Started ${s.createdAt}` : ''}
                    </span>
                  </div>
                  {!s.current && (
                    <button
                      type="button"
                      disabled={revokingId === id}
                      onClick={() => handleRevoke(id)}
                      className="rounded-[6px] border border-[#eb0000] px-3 py-1.5 text-[12px] font-medium text-[#eb0000] transition-opacity disabled:opacity-50"
                    >
                      {revokingId === id ? 'Revoking…' : 'Revoke'}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      <ProfileActions />
    </div>
  );
}

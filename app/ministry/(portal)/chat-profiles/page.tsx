'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { useStepUp } from '@/components/ministry/use-step-up';
import { UnavailableNotice, isUnavailableError } from '@/components/shared/unavailable-notice';
import {
  deleteChatProfile,
  getChatProfile,
  getChatProfileOptions,
  saveChatProfile,
  type ChatProfile,
  type ChatProfileOption,
} from '@/lib/api/auth';

const EMPTY_PROFILE: ChatProfile = { displayName: '', teamLabel: '', greeting: '' };
const FIELD = 'rounded-[8px] border border-[#ddd] bg-white px-3 text-[13px] outline-none focus:border-brand-blue';
const LABEL = 'flex flex-col gap-1.5 text-[12px] font-medium text-[#333]';

export default function ChatProfilesPage() {
  const [staff, setStaff] = useState<ChatProfileOption[] | null>(null);
  const [unavailable, setUnavailable] = useState(false);
  const [userId, setUserId] = useState('');
  const [profile, setProfile] = useState<ChatProfile | null>(null);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const { runWithStepUp, stepUpDialog } = useStepUp();

  useEffect(() => {
    getChatProfileOptions()
      .then(setStaff)
      .catch((e: unknown) => {
        if (isUnavailableError(e)) setUnavailable(true);
        else toast.error(e instanceof Error ? e.message : 'Could not load staff accounts.');
        setStaff([]);
      });
  }, []);

  useEffect(() => {
    if (!userId) return;
    let live = true;
    getChatProfile(userId)
      .then((value) => {
        if (!live) return;
        setSaved(Boolean(value));
        setProfile(value ?? EMPTY_PROFILE);
      })
      .catch((e: unknown) => {
        if (!live) return;
        toast.error(e instanceof Error ? e.message : 'Could not load the chat profile.');
        setUserId('');
      });
    return () => {
      live = false;
    };
  }, [userId]);

  function selectStaff(id: string) {
    setProfile(null);
    setSaved(false);
    setUserId(id);
  }

  async function handleSave(event: React.FormEvent) {
    event.preventDefault();
    if (busy || !profile?.displayName.trim()) return;
    setBusy(true);
    try {
      await runWithStepUp(
        () => saveChatProfile(userId, profile),
        () => {
          setSaved(true);
          toast.success('Chat profile saved.');
        }
      );
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Could not save the chat profile.');
    } finally {
      setBusy(false);
    }
  }

  async function handleRemove() {
    if (busy) return;
    setBusy(true);
    try {
      await runWithStepUp(
        () => deleteChatProfile(userId),
        () => {
          setProfile(EMPTY_PROFILE);
          setSaved(false);
          toast.success('Chat profile removed. The account display name is used instead.');
        }
      );
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Could not remove the chat profile.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-[26px] font-bold lg:text-[32px]">Chat profiles</h1>
          <p className="mt-1 text-[14px] text-brand-gray-500">
            Set the name, team label and greeting people see in Live Chat.
          </p>
        </div>
        <Link
          href="/ministry/live-chat"
          className="rounded-[8px] border border-[#ddd] bg-white px-3 py-2 text-[13px] font-medium no-underline hover:bg-[#f5f5f5]"
        >
          Back to Live Chat
        </Link>
      </div>

      {unavailable && (
        <UnavailableNotice title="Chat profiles are not available yet">
          The platform API running on this server does not include chat profiles, so they cannot be managed from here.
        </UnavailableNotice>
      )}

      {!unavailable && (
        <form onSubmit={(e) => void handleSave(e)} aria-busy={busy} className="grid max-w-[640px] gap-4 rounded-[14px] bg-white p-6">
          <label className={LABEL}>
            Staff account
            <select
              value={userId}
              disabled={busy || !staff?.length}
              onChange={(e) => selectStaff(e.target.value)}
              className={`h-[40px] ${FIELD}`}
            >
              <option value="">
                {!staff ? 'Loading staff…' : staff.length ? 'Select an account' : 'No staff accounts available'}
              </option>
              {staff?.map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}
            </select>
          </label>

          {userId && !profile && <p role="status" className="text-[13px] text-brand-gray-400">Loading profile…</p>}

          {profile && (
            <>
              <label className={LABEL}>
                Chat display name
                <input
                  required
                  maxLength={120}
                  value={profile.displayName}
                  disabled={busy}
                  onChange={(e) => setProfile({ ...profile, displayName: e.target.value })}
                  className={`h-[40px] ${FIELD}`}
                />
              </label>
              <label className={LABEL}>
                Team label
                <input
                  maxLength={120}
                  value={profile.teamLabel ?? ''}
                  disabled={busy}
                  onChange={(e) => setProfile({ ...profile, teamLabel: e.target.value })}
                  className={`h-[40px] ${FIELD}`}
                />
              </label>
              <label className={LABEL}>
                Greeting
                <textarea
                  maxLength={300}
                  rows={3}
                  value={profile.greeting ?? ''}
                  disabled={busy}
                  onChange={(e) => setProfile({ ...profile, greeting: e.target.value })}
                  className={`py-2 ${FIELD}`}
                />
              </label>
              <div className="flex flex-wrap gap-2">
                <button
                  type="submit"
                  disabled={busy || !profile.displayName.trim()}
                  className="h-[40px] rounded-[8px] bg-brand-blue px-5 text-[13px] font-medium text-white hover:opacity-90 disabled:opacity-50"
                >
                  {saved ? 'Save profile' : 'Create profile'}
                </button>
                {saved && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleRemove()}
                    className="h-[40px] rounded-[8px] border border-[#ddd] bg-white px-5 text-[13px] font-medium hover:bg-[#f5f5f5] disabled:opacity-50"
                  >
                    Remove profile
                  </button>
                )}
              </div>
            </>
          )}
        </form>
      )}
      {stepUpDialog}
    </div>
  );
}

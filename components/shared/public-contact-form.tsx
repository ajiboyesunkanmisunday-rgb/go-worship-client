'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { useStepUp } from '@/components/ministry/use-step-up';
import { LoadError } from '@/components/shared/load-error';
import { getAccountPublicProfile, updateAccountPublicProfile, type AccountPublicProfile } from '@/lib/api/system';
import { useLoad } from '@/lib/api/use-load';
import { socialToText, textToSocial } from '@/lib/social-links';

const FIELD = 'rounded-[8px] border border-[#ddd] px-3 text-[13px] font-normal outline-none focus:border-brand-blue';

const INPUTS: { field: 'headline' | 'email' | 'phone'; label: string; type: string; placeholder: string }[] = [
  { field: 'headline', label: 'Footer headline', type: 'text', placeholder: 'e.g. Contact Us' },
  { field: 'email', label: 'Public email', type: 'email', placeholder: 'contact@yourchurch.org' },
  { field: 'phone', label: 'Public phone', type: 'tel', placeholder: '+1 (202) 555-0100' },
];

/**
 * The account's public contact details and website enquiry switch, for the platform
 * and for a church. They are saved separately from branding.
 */
export function PublicContactForm() {
  const profile = useLoad(getAccountPublicProfile);
  const [edits, setEdits] = useState<Partial<AccountPublicProfile>>({});
  const [socialEdit, setSocialEdit] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const { runWithStepUp, stepUpDialog } = useStepUp();

  if (profile.failed) {
    return (
      <LoadError
        message="Public contact details could not be loaded, so they cannot be changed right now."
        onRetry={profile.reload}
      />
    );
  }
  if (!profile.data) return <p role="status" className="text-[13px] text-[#666]">Loading contact details…</p>;

  const form: AccountPublicProfile = { ...profile.data, ...edits };
  const social = socialEdit ?? socialToText(profile.data.social);
  const set = (change: Partial<AccountPublicProfile>) => setEdits((previous) => ({ ...previous, ...change }));

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const links = textToSocial(social);
      await runWithStepUp(
        () => updateAccountPublicProfile({ ...form, social: links }),
        () => {
          toast.success('Contact details saved.');
          profile.reload();
        }
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not save the contact details.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <form
        onSubmit={(e) => void handleSave(e)}
        className="grid grid-cols-1 gap-5 rounded-[16px] border border-[#eee] bg-white p-6 md:grid-cols-2"
      >
        {INPUTS.map(({ field, label, type, placeholder }) => (
          <label key={field} className="flex flex-col gap-1.5 text-[13px] font-medium">
            {label}
            <input
              type={type}
              value={form[field] ?? ''}
              onChange={(e) => set({ [field]: e.target.value })}
              placeholder={placeholder}
              className={`h-[42px] ${FIELD}`}
            />
          </label>
        ))}
        <label className="flex flex-col gap-1.5 text-[13px] font-medium">
          Public address
          <textarea
            value={form.address ?? ''}
            onChange={(e) => set({ address: e.target.value })}
            rows={2}
            maxLength={600}
            className={`resize-none py-2.5 ${FIELD}`}
          />
        </label>
        <label className="flex flex-col gap-1.5 text-[13px] font-medium md:col-span-2">
          Account description
          <textarea
            value={form.description ?? ''}
            onChange={(e) => set({ description: e.target.value })}
            rows={3}
            maxLength={1000}
            className={`resize-none py-2.5 ${FIELD}`}
          />
        </label>
        <label className="flex flex-col gap-1.5 text-[13px] font-medium md:col-span-2">
          Social links (Label=https://address, one per line)
          <textarea
            value={social}
            onChange={(e) => setSocialEdit(e.target.value)}
            rows={4}
            maxLength={6700}
            placeholder={'Facebook=https://facebook.com/yourchurch\nInstagram=https://instagram.com/yourchurch'}
            className={`resize-none py-2.5 ${FIELD}`}
          />
        </label>
        <label className="flex items-center gap-2 text-[13px] md:col-span-2">
          <input
            type="checkbox"
            checked={Boolean(form.enquiriesEnabled)}
            onChange={(e) => set({ enquiriesEnabled: e.target.checked })}
            className="size-4 rounded border-[#ddd] accent-brand-blue"
          />
          Accept website enquiries in the admin inbox
        </label>
        <div className="md:col-span-2">
          <button
            type="submit"
            disabled={saving}
            className="flex h-[42px] items-center rounded-[8px] bg-brand-blue px-6 text-[13px] font-medium text-white hover:opacity-90 disabled:opacity-50"
          >
            {saving ? 'Saving…' : 'Save public contact details'}
          </button>
        </div>
      </form>
      {stepUpDialog}
    </>
  );
}

'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';
import { StepUpMfaDialog, isStepUpChallenge, type StepUpMfaChallengeResponse } from '@/components/shared/step-up-mfa-dialog';
import { createTenantSeries } from '@/lib/api/tenant';

const FIELD = 'rounded-[8px] border border-[#ddd] bg-white px-3 text-[13px] outline-none focus:border-brand-blue';
const LABEL = 'flex flex-col gap-1.5 text-[12px] font-medium text-[#333]';

export default function NewSeriesPage() {
  const router = useRouter();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [busy, setBusy] = useState(false);
  const [challenge, setChallenge] = useState<StepUpMfaChallengeResponse | null>(null);

  function finished() {
    setChallenge(null);
    toast.success('Series created.');
    router.push('/ministry/media');
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (busy || !title.trim()) return;
    setBusy(true);
    try {
      const result = await createTenantSeries({
        title: title.trim(),
        description: description.trim() || undefined,
      });
      if (isStepUpChallenge(result)) {
        setChallenge(result);
        return;
      }
      finished();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Could not create the series.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-[26px] font-bold lg:text-[32px]">Create a series</h1>
        <p className="mt-1 text-[14px] text-brand-gray-500">Group related sermons under one title.</p>
      </div>

      <form onSubmit={(e) => void handleSubmit(e)} aria-busy={busy} className="grid max-w-[640px] gap-4 rounded-[14px] bg-white p-6">
        <label className={LABEL}>
          Series title
          <input required maxLength={150} value={title} onChange={(e) => setTitle(e.target.value)} className={`h-[40px] ${FIELD}`} />
        </label>
        <label className={LABEL}>
          Description
          <textarea rows={4} maxLength={500} value={description} onChange={(e) => setDescription(e.target.value)} className={`py-2 ${FIELD}`} />
        </label>
        <div className="flex gap-2">
          <button
            type="submit"
            disabled={busy || !title.trim()}
            className="h-[40px] rounded-[8px] bg-brand-blue px-5 text-[13px] font-medium text-white hover:opacity-90 disabled:opacity-50"
          >
            {busy ? 'Creating…' : 'Create series'}
          </button>
          <Link
            href="/ministry/media"
            className="flex h-[40px] items-center rounded-[8px] border border-[#ddd] px-5 text-[13px] font-medium no-underline hover:bg-[#f5f5f5]"
          >
            Cancel
          </Link>
        </div>
      </form>

      {challenge && (
        <StepUpMfaDialog challenge={challenge} onSuccess={finished} onClose={() => setChallenge(null)} />
      )}
    </div>
  );
}

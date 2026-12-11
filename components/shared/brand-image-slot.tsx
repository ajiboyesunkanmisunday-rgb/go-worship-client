'use client';

import { useRef, useState } from 'react';
import { Trash2, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { ConfirmModal } from '@/components/shared/confirm-modal';
import { DetailsDialog } from '@/components/shared/details-dialog';
import { Button } from '@/components/ui/button';
import { BRAND_IMAGE_RULES, brandImageProblem } from '@/lib/brand-asset';

export type BrandImageSlotInfo = { category: string; label: string; hint: string };

/**
 * One brand image: upload or replace it, with a preview before anything is
 * sent, and remove it after a confirmation.
 */
export function BrandImageSlot({
  slot,
  asset,
  onUpload,
  onDelete,
}: {
  slot: BrandImageSlotInfo;
  asset?: { id?: string; url?: string };
  onUpload: (category: string, file: File) => Promise<unknown>;
  onDelete: (assetId: string) => Promise<unknown>;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [chosen, setChosen] = useState<{ file: File; preview: string } | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [busy, setBusy] = useState(false);

  const choose = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const problem = brandImageProblem(slot.category, slot.label, file);
    if (problem) {
      toast.error(problem);
      return;
    }
    setChosen({ file, preview: URL.createObjectURL(file) });
  };

  const discard = () => {
    if (chosen) URL.revokeObjectURL(chosen.preview);
    setChosen(null);
  };

  const run = async (action: () => Promise<unknown>) => {
    setBusy(true);
    try {
      await action();
    } finally {
      setBusy(false);
    }
  };

  const upload = () => {
    if (!chosen) return;
    const { file } = chosen;
    discard();
    void run(() => onUpload(slot.category, file));
  };

  return (
    <div className="flex flex-col gap-3 rounded-[12px] border border-[#eee] bg-white p-4">
      {asset?.url ? (
        <div className="relative flex h-[100px] items-center justify-center overflow-hidden rounded-[8px] bg-[#f6f8fc]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={asset.url} alt={slot.label} className="max-h-full max-w-full object-contain" />
          <button
            type="button"
            onClick={() => setConfirmingDelete(true)}
            disabled={busy}
            aria-label={`Remove ${slot.label.toLowerCase()}`}
            title="Remove image"
            className="absolute right-2 top-2 flex size-7 items-center justify-center rounded-full bg-white/90 shadow hover:bg-red-50 disabled:opacity-50"
          >
            <Trash2 className="size-3.5 text-[#eb0000]" />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => input.current?.click()}
          disabled={busy}
          className="flex h-[100px] flex-col items-center justify-center gap-2 rounded-[8px] border border-dashed border-[#ddd] bg-[#fafafa] transition-colors hover:border-brand-blue hover:bg-brand-blue/10 disabled:opacity-50"
        >
          <Upload className="size-5 text-[#999]" />
          <span className="text-[12px] text-[#666]">{busy ? 'Uploading…' : 'Click to upload'}</span>
        </button>
      )}
      <input
        ref={input}
        type="file"
        accept={BRAND_IMAGE_RULES[slot.category]?.types.join(',')}
        className="hidden"
        onChange={choose}
      />
      <div>
        <p className="text-[13px] font-medium text-[#111]">{slot.label}</p>
        <p className="text-[11px] text-[#999]">{slot.hint}</p>
      </div>
      {asset?.url && (
        <button
          type="button"
          onClick={() => input.current?.click()}
          disabled={busy}
          aria-label={`Replace ${slot.label.toLowerCase()}`}
          className="self-start text-[12px] font-medium text-brand-blue hover:opacity-70 disabled:opacity-50"
        >
          {busy ? 'Working…' : 'Replace'}
        </button>
      )}

      {chosen && (
        <DetailsDialog title={`${slot.label} preview`} onClose={discard}>
          <div className="flex flex-col gap-4">
            <div className="flex justify-center rounded-[8px] bg-[#f6f8fc] p-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={chosen.preview} alt="Chosen image" className="max-h-[320px] max-w-full object-contain" />
            </div>
            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={discard}>Cancel</Button>
              <Button onClick={upload}>{asset ? 'Replace image' : 'Upload image'}</Button>
            </div>
          </div>
        </DetailsDialog>
      )}
      <ConfirmModal
        open={confirmingDelete}
        onOpenChange={setConfirmingDelete}
        description={`The ${slot.label.toLowerCase()} will be removed.`}
        onConfirm={() => {
          setConfirmingDelete(false);
          const id = asset?.id;
          if (id) void run(() => onDelete(id));
        }}
      />
    </div>
  );
}

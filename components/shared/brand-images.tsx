'use client';

import { useEffect, useState } from 'react';
import { ImageOff } from 'lucide-react';
import { toast } from 'sonner';
import { ConfirmModal } from '@/components/shared/confirm-modal';
import { SectionHeading } from '@/components/shared/section-heading';
import { slotImage, type SlotAsset, type SlotImage } from '@/lib/api/site-photos';
import {
  BRAND_IMAGE_RULES,
  BRAND_SLOTS,
  brandImageProblem,
  brandInitials,
  brandSlotUse,
  type BrandScope,
} from '@/lib/brand-asset';
import { cn } from '@/lib/utils';

const CHECKERS = {
  backgroundImage: 'repeating-conic-gradient(#e6e9ef 0% 25%, #fff 0% 50%)',
  backgroundSize: '20px 20px',
};

const PHOTOS = ['OG_IMAGE', 'LOGIN_BACKGROUND'];
const LOGOS = ['LOGO', 'LOGO_DARK', 'LOGO_MARK'];

type Shown = SlotImage | { state: 'chosen'; src: string; fileName: string };

function statusOf(image: Shown): string {
  const { state } = image;
  if (state === 'saved') return 'Saved image';
  if (state === 'chosen') return 'Selected file, not uploaded';
  if (state === 'template') return 'From the website template';
  if (state === 'standard') return 'Standard icon';
  if (state === 'standin') {
    return 'standIn' in image && image.standIn === 'LOGO' ? 'Using the primary logo' : 'Using the logo mark';
  }
  return 'Not uploaded';
}

function Picture({
  category,
  image,
  initials,
  large,
}: {
  category: string;
  image: Shown;
  initials: string;
  large?: boolean;
}) {
  if (image.src) {
    const size = !large
      ? 'max-h-full max-w-full'
      : PHOTOS.includes(category)
        ? 'max-h-[320px] w-full'
        : 'max-h-[180px] max-w-[80%]';
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={image.src} alt={large ? 'Preview' : ''} className={cn('object-contain', size)} />
    );
  }
  if (LOGOS.includes(category)) {
    return (
      <span
        aria-hidden="true"
        className={cn(
          'flex items-center justify-center bg-brand-blue font-bold text-white',
          large ? 'size-[104px] rounded-[18px] text-[32px]' : 'size-10 rounded-[10px] text-[14px]'
        )}
      >
        {initials}
      </span>
    );
  }
  return (
    <span className="flex flex-col items-center gap-2 text-[13px]">
      <ImageOff aria-hidden="true" className={large ? 'size-7' : 'size-5'} />
      {large && 'No image uploaded for this location'}
    </span>
  );
}

/**
 * Every brand image in one place: a large preview of what the chosen location
 * shows now or will show, and upload or removal for it.
 */
export function BrandImages({
  scope,
  brandName,
  assets,
  templatePhoto,
  templatePictureChosen,
  onUpload,
  onDelete,
}: {
  scope: BrandScope;
  brandName: string;
  assets: SlotAsset[];
  templatePhoto?: string;
  /** The template has a picture of its own for the home page, which covers an upload. */
  templatePictureChosen?: boolean;
  /** Resolves true once the server has taken the file. */
  onUpload: (category: string, file: File) => Promise<boolean>;
  onDelete: (assetId: string) => Promise<unknown>;
}) {
  const [category, setCategory] = useState(BRAND_SLOTS[0].category);
  const [chosen, setChosen] = useState<{ file: File; preview: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  // A new key empties the file input.
  const [picker, setPicker] = useState(0);

  useEffect(() => () => { if (chosen) URL.revokeObjectURL(chosen.preview); }, [chosen]);

  const initials = brandInitials(brandName) || 'GW';
  const slot = BRAND_SLOTS.find((s) => s.category === category) ?? BRAND_SLOTS[0];
  const shown = (of: string): Shown =>
    chosen && of === category
      ? { state: 'chosen', src: chosen.preview, fileName: chosen.file.name }
      : slotImage(of, assets, templatePhoto);
  const current = shown(category);
  const savedId = slotImage(category, assets).id;

  const discard = () => {
    setChosen(null);
    setPicker((n) => n + 1);
  };

  const select = (next: string) => {
    setCategory(next);
    discard();
  };

  const choose = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const problem = brandImageProblem(category, slot.label, file);
    if (problem) {
      toast.error(problem);
      discard();
      return;
    }
    setChosen({ file, preview: URL.createObjectURL(file) });
  };

  const upload = async () => {
    if (!chosen) return;
    setBusy(true);
    try {
      if (await onUpload(category, chosen.file)) discard();
    } finally {
      setBusy(false);
    }
  };

  const darkPreview = category === 'LOGO_DARK';

  return (
    <section className="flex min-w-0 flex-col gap-5 rounded-[16px] border border-[#eee] bg-white p-4 sm:p-6">
      <div className="flex flex-col gap-2 lg:flex-row lg:items-start lg:justify-between">
        <SectionHeading>Brand images and icons</SectionHeading>
        <p className="max-w-[520px] text-[13px] text-brand-gray-500">
          Upload an image for each location. Without a logo, website headers and the footer show the initials of the
          brand name. Select a location to see a larger preview.
        </p>
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <figure className="flex min-h-[340px] min-w-0 flex-col overflow-hidden rounded-[16px] bg-[#172033] text-white">
          <figcaption className="p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-white/60">Brand asset preview</span>
              <span role="status" className="rounded-full border border-white/20 px-3 py-1 text-[11px]">
                {statusOf(current)}
              </span>
            </div>
            <h3 className="mt-2 text-[20px] font-semibold">{slot.label}</h3>
            <p className="mt-1 text-[12px] text-white/75">{brandSlotUse(category, scope)}</p>
            {category === 'OG_IMAGE' && templatePictureChosen && (
              <p className="mt-1 text-[12px] text-[#ffd27d]">
                The home page shows the picture chosen in the website template instead. Change it under Site templates.
              </p>
            )}
            {'fileName' in current && current.fileName && (
              <p className="mt-1 break-all text-[12px] text-white/50">{current.fileName}</p>
            )}
          </figcaption>
          <div
            className={cn('flex flex-1 items-center justify-center p-4', darkPreview && 'bg-brand-navy')}
            style={darkPreview || PHOTOS.includes(category) ? undefined : { ...CHECKERS, color: '#434343' }}
          >
            <Picture category={category} image={current} initials={initials} large />
          </div>
        </figure>

        <ul className="grid min-w-0 grid-cols-2 content-start gap-3 sm:grid-cols-3">
          {BRAND_SLOTS.map((item) => {
            const image = shown(item.category);
            const selected = item.category === category;
            const dark = item.category === 'LOGO_DARK';
            return (
              <li key={item.category}>
                <button
                  type="button"
                  aria-pressed={selected}
                  onClick={() => select(item.category)}
                  className={cn(
                    'flex h-full w-full flex-col items-center gap-1 rounded-[12px] border p-3 text-center',
                    dark ? 'bg-brand-navy text-white' : 'bg-white',
                    selected ? 'border-brand-blue ring-2 ring-brand-blue' : 'border-[#eee]'
                  )}
                >
                  <span className="flex h-[52px] w-full items-center justify-center">
                    <Picture category={item.category} image={image} initials={initials} />
                  </span>
                  <span className="text-[12px] font-medium">{item.label}</span>
                  <span className={cn('text-[11px]', dark ? 'text-white/60' : 'text-brand-gray-500')}>
                    {statusOf(image)}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="flex flex-col gap-3 border-t border-[#eee] pt-4 lg:flex-row lg:items-end">
        <label className="flex min-w-0 flex-col gap-1.5 text-[13px] font-medium lg:w-[260px]">
          Image location
          <select
            value={category}
            onChange={(e) => select(e.target.value)}
            className="h-[42px] rounded-[8px] border border-[#ddd] bg-white px-3 text-[13px] font-normal"
          >
            {BRAND_SLOTS.map((item) => (
              <option key={item.category} value={item.category}>{item.label}</option>
            ))}
          </select>
        </label>
        <label className="flex min-w-0 flex-1 flex-col gap-1.5 text-[13px] font-medium">
          Choose an image
          <input
            key={picker}
            type="file"
            accept={BRAND_IMAGE_RULES[category]?.types.join(',')}
            onChange={choose}
            className="h-[42px] w-full min-w-0 rounded-[8px] border border-[#ddd] px-2 py-2 text-[12px] font-normal"
          />
        </label>
        <div className="flex flex-wrap gap-2">
          {chosen && (
            <button type="button" onClick={discard} className="h-[42px] rounded-[8px] border border-[#ddd] px-4 text-[13px]">
              Use saved image
            </button>
          )}
          <button
            type="button"
            onClick={() => void upload()}
            disabled={!chosen || busy}
            className="h-[42px] rounded-[8px] bg-brand-blue px-4 text-[13px] font-medium text-white disabled:opacity-50"
          >
            {busy ? 'Uploading…' : 'Upload brand image'}
          </button>
          {!chosen && savedId && (
            <button
              type="button"
              onClick={() => setConfirmingDelete(true)}
              disabled={busy}
              className="h-[42px] rounded-[8px] border border-[#eb0000]/40 px-4 text-[13px] text-[#c40000] disabled:opacity-50"
            >
              Remove image
            </button>
          )}
        </div>
      </div>

      <ConfirmModal
        open={confirmingDelete}
        onOpenChange={setConfirmingDelete}
        description={`The ${slot.label.toLowerCase()} will be removed.`}
        onConfirm={() => {
          setConfirmingDelete(false);
          if (!savedId) return;
          setBusy(true);
          void onDelete(savedId).finally(() => setBusy(false));
        }}
      />
    </section>
  );
}

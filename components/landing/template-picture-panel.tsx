'use client';

import { useState } from 'react';
import Link from 'next/link';
import { RotateCcw } from 'lucide-react';
import { toast } from 'sonner';
import type { PhotoSlot, TemplatePhotos } from '@/lib/api/site-photos';
import { toTemplatePhoto } from '@/lib/template-photo';

const SLOTS: { slot: PhotoSlot; name: string; use: string }[] = [
  { slot: 'hero', name: 'Main picture', use: 'Behind the top of the home page and the page banners.' },
  { slot: 'detail', name: 'Second picture', use: 'Beside features, stories and closing invitations.' },
];

export function TemplatePicturePanel({
  shown,
  chosen,
  uploadedHero,
  brandingHref,
  onChange,
}: {
  /** The template's pictures, chosen or its own. */
  shown: TemplatePhotos;
  chosen: TemplatePhotos;
  /** The home page picture uploaded under Branding, if there is one. */
  uploadedHero?: string;
  brandingHref: string;
  /** Without a value the template's own picture comes back. */
  onChange: (slot: PhotoSlot, photo?: string) => void;
}) {
  const [preparing, setPreparing] = useState<PhotoSlot>();

  const choose = async (slot: PhotoSlot, input: HTMLInputElement) => {
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    setPreparing(slot);
    try {
      onChange(slot, await toTemplatePhoto(file));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'The picture could not be used.');
    } finally {
      setPreparing(undefined);
    }
  };

  return (
    <>
      {SLOTS.map(({ slot, name, use }) => {
        const covered = slot === 'hero' && !chosen.hero ? uploadedHero : undefined;
        const src = covered ?? shown[slot];
        return (
          <section key={slot} className="flex flex-col gap-2 rounded-[12px] border border-[#eee] p-3">
            <h3 className="text-[13px] font-semibold">{name}</h3>
            <p className="text-[12px] text-brand-gray-500">{use}</p>
            {src ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={src} alt={`${name} now`} className="aspect-[16/10] w-full rounded-[8px] object-cover" />
            ) : (
              <p className="rounded-[8px] bg-[#f5f5f5] px-3 py-6 text-center text-[12px] text-brand-gray-500">
                No picture
              </p>
            )}
            {covered && (
              <p className="text-[12px] text-brand-gray-500">
                This is the picture uploaded under Branding. One chosen here is shown instead of it.
              </p>
            )}
            <label className="flex flex-col gap-1 text-[12px] font-medium">
              {preparing === slot ? 'Preparing picture…' : `Choose a new ${name.toLowerCase()}`}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                disabled={preparing !== undefined}
                onChange={(e) => void choose(slot, e.currentTarget)}
                className="text-[12px] font-normal file:mr-2 file:rounded-[6px] file:border file:border-[#ddd] file:bg-white file:px-3 file:py-1.5"
              />
            </label>
            {chosen[slot] && (
              <button
                type="button"
                onClick={() => onChange(slot)}
                className="flex items-center gap-1 self-start text-[12px] font-medium text-brand-blue hover:opacity-70"
              >
                <RotateCcw aria-hidden="true" className="size-3.5" />
                Remove the chosen picture
              </button>
            )}
          </section>
        );
      })}
      <p className="text-[12px] text-brand-gray-500">
        Logos and icons are changed under{' '}
        <Link href={brandingHref} className="font-medium text-brand-blue underline">
          Branding
        </Link>
        .
      </p>
    </>
  );
}

'use client';

import { Button } from '@/components/ui/button';
import { SheetPage } from '@/components/ui/sheet-page';
import { ArrowLeft } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { UnavailableNotice } from '@/components/shared/unavailable-notice';

/** Add / Edit tag slide-over (Figma 151:12062 add, 151:12406 edit). */
export function TagForm({
  mode,
  backTo,
}: {
  mode: 'add' | 'edit';
  backTo?: string;
  id?: string;
}) {
  const router = useRouter();
  const back = backTo ?? '/sermon-admin/tags';
  const title = mode === 'edit' ? 'Edit tag' : 'Add new tag';

  return (
    <SheetPage className="w-full max-w-[665px]!" backLink={back} title={title}>
      <div className="flex h-full w-full flex-col gap-6 overflow-y-auto px-6 pt-[64px] pb-10 md:px-[60px]">
        <button
          type="button"
          onClick={() => router.push(back)}
          aria-label="Go back"
          className="w-fit text-black transition-opacity hover:opacity-70"
        >
          <ArrowLeft className="size-6" />
        </button>

        <h1 className="text-center text-[24px] font-bold">{title}</h1>

        <UnavailableNotice title="Tags are not available yet">
          Tags cannot be added or changed at the moment.
        </UnavailableNotice>

        <Button size="lg" variant="outline" className="h-[52px] w-full" onClick={() => router.push(back)}>
          Close
        </Button>
      </div>
    </SheetPage>
  );
}

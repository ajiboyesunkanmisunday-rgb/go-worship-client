'use client';

import { Button } from '@/components/ui/button';
import { SheetPage } from '@/components/ui/sheet-page';
import { ArrowLeft } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { GroupsUnavailable } from './shared';

export function ViewGroup() {
  const router = useRouter();
  const back = '/group-leader/groups';

  return (
    <SheetPage
      className="w-full max-w-[665px]!"
      backLink={back}
      title="Group Overview"
    >
      <div className="flex h-full w-full flex-col gap-6 overflow-y-auto px-6 pt-[64px] pb-10 md:px-[60px]">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.push(back)}
            aria-label="Go back"
            className="text-black transition-opacity hover:opacity-70"
          >
            <ArrowLeft className="size-6" />
          </button>
          <h1 className="text-[20px] font-bold text-brand-blue">Group Overview</h1>
        </div>

        <GroupsUnavailable />

        <Button size="lg" variant="outline" className="h-[52px] w-full" onClick={() => router.push(back)}>
          Close
        </Button>
      </div>
    </SheetPage>
  );
}

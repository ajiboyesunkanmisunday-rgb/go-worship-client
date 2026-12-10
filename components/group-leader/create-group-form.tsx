'use client';

import { Button } from '@/components/ui/button';
import { SheetPage } from '@/components/ui/sheet-page';
import { ArrowLeft } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { GroupsUnavailable } from './shared';

export function CreateGroupForm({
  basePath = '/group-leader/groups',
  mode = 'create',
}: {
  basePath?: string;
  mode?: 'create' | 'edit';
  id?: string;
} = {}) {
  const router = useRouter();
  const title = mode === 'edit' ? 'Edit Group' : 'Create Group';

  return (
    <SheetPage className="w-full max-w-[665px]!" backLink={basePath} title={title}>
      <div className="flex h-full w-full flex-col gap-6 overflow-y-auto px-6 pt-[64px] pb-10 md:px-[60px]">
        <button
          type="button"
          onClick={() => router.push(basePath)}
          aria-label="Go back"
          className="w-fit text-black transition-opacity hover:opacity-70"
        >
          <ArrowLeft className="size-6" />
        </button>

        <h1 className="text-center text-[24px] font-bold">{title}</h1>

        <GroupsUnavailable />

        <Button size="lg" variant="outline" className="h-[52px] w-full" onClick={() => router.push(basePath)}>
          Close
        </Button>
      </div>
    </SheetPage>
  );
}

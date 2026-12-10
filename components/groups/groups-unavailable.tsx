'use client';

import { ArrowLeft } from 'lucide-react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { UnavailableNotice } from '@/components/shared/unavailable-notice';
import { SheetPage } from '../ui/sheet-page';

export function GroupsNotice() {
  return (
    <UnavailableNotice title="Groups are not available yet">
      Church groups cannot be shown or joined here yet. Contact your church to find a group.
    </UnavailableNotice>
  );
}

export function GroupsUnavailableSheet({ title }: { title: string }) {
  const router = useRouter();

  return (
    <SheetPage className="w-full max-w-[665px]!" backLink="/dashboard/groups" title={title}>
      <div className="flex h-full w-full flex-col overflow-y-auto px-6 pt-[56px] pb-10 md:px-[54px]">
        <button
          type="button"
          onClick={() => router.push('/dashboard/groups')}
          aria-label="Go back"
          className="text-black transition-opacity hover:opacity-70"
        >
          <ArrowLeft className="size-6" />
        </button>

        <Image
          src="/auth/infinity-blue.svg"
          alt="Go Worship"
          width={64}
          height={22}
          className="mt-6 h-[22px] w-[64px]"
        />

        <h1 className="mt-3 mb-6 font-poppins text-[24px] font-medium -tracking-[0.01em] lg:text-[27px]">
          {title}
        </h1>

        <GroupsNotice />
      </div>
    </SheetPage>
  );
}

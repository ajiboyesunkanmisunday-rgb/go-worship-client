'use client';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { SheetPage } from '@/components/ui/sheet-page';
import { LoadError } from '@/components/shared/load-error';
import { formatDate } from '@/components/sermon-admin/content';
import { ArrowLeft, Loader2, UserRound } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useCallback } from 'react';
import { getTenantRoleById } from '@/lib/api/tenant';
import { useLoad } from '@/lib/api/use-load';

function SectionBar({ label }: { label: string }) {
  return (
    <div className="rounded-[6px] bg-brand-blue/10 px-3 py-2 text-[13px] font-semibold text-brand-blue">
      {label}
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <label className="flex flex-col gap-1.5 text-[13px] font-medium text-[#333]">
      {label}
      <Input readOnly value={value} className="h-[46px] text-brand-gray-500" />
    </label>
  );
}

/** Admin Management → role detail page. */
export function ViewAccount({ id }: { id: string }) {
  const router = useRouter();
  const back = '/ministry/admin-management';
  const role = useLoad(useCallback(() => getTenantRoleById(id), [id]));

  return (
    <SheetPage
      className="w-full max-w-[665px]!"
      backLink={back}
      title="Role details"
    >
      <div className="flex h-full w-full flex-col gap-6 overflow-y-auto px-6 pt-[64px] pb-10 md:px-[60px]">
        <button
          type="button"
          onClick={() => router.push(back)}
          aria-label="Go back"
          className="w-fit text-black transition-opacity hover:opacity-70"
        >
          <ArrowLeft className="size-6" />
        </button>

        {role.failed ? (
          <LoadError message="This role could not be loaded." onRetry={role.reload} />
        ) : !role.data ? (
          <div role="status" aria-label="Loading role" className="flex justify-center py-10">
            <Loader2 className="size-7 animate-spin text-brand-blue" />
          </div>
        ) : (
          <>
            <div className="flex items-start justify-between gap-4">
              <div>
                <h1 className="text-[22px] font-bold">{role.data.name ?? role.data.code}</h1>
                <p className="mt-2 text-[12px] text-brand-gray-500">
                  Status:{' '}
                  <span className="font-medium text-[#333]">{role.data.active === false ? 'Inactive' : 'Active'}</span>
                </p>
                {role.data.updatedAt && (
                  <p className="mt-1 text-[12px] text-brand-gray-500">
                    Last updated: <span className="text-[#333]">{formatDate(role.data.updatedAt)}</span>
                  </p>
                )}
              </div>
              <span className="flex size-[64px] shrink-0 items-center justify-center rounded-full bg-[#ff8d28]">
                <UserRound className="size-8 text-white" />
              </span>
            </div>

            <SectionBar label="Role Info:" />
            <div className="flex flex-col gap-4">
              <Field label="Role name" value={role.data.name ?? ''} />
              <Field label="Description" value={role.data.description ?? ''} />
            </div>
          </>
        )}

        <Button size="lg" variant="outline" className="h-[52px] w-full" onClick={() => router.push(back)}>
          Close
        </Button>
      </div>
    </SheetPage>
  );
}

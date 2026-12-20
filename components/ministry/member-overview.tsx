'use client';

import { SectionHeading } from '@/components/shared/section-heading';
import { Button } from '@/components/ui/button';
import { SheetPage } from '@/components/ui/sheet-page';
import { cn } from '@/lib/utils';
import { ArrowLeft, ChevronDown } from 'lucide-react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useLeave } from '@/components/shared/popup';
import { useCallback, useState, useEffect, useRef } from 'react';
import { useStepUp } from '@/components/ministry/use-step-up';
import { ConfirmModal } from '@/components/shared/confirm-modal';
import { LoadError } from '@/components/shared/load-error';
import { useLoad } from '@/lib/api/use-load';
import {
  getTenantMembers,
  getTenantRoles,
  getTenantUserRoleIds,
  activateTenantUser,
  suspendTenantUser,
  unlockTenantUser,
  forcePasswordResetTenantUser,
  resetMfaTenantUser,
  revokeSessionsTenantUser,
  deleteTenantUser,
  migrateTenantUserToCustomer,
  type TenantMember,
} from '@/lib/api/tenant';
import { toast } from 'sonner';

function ReadonlyField({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="field-label">{label}</label>
      <div className="flex min-h-[48px] items-center rounded-[6px] border border-[#e5e5e5] px-3 py-2 text-[13px] text-brand-gray-500">
        {value || '—'}
      </div>
    </div>
  );
}

type ActionItem = {
  label: string;
  handler: () => void;
  danger?: boolean;
};

function ActionsMenu({ items }: { items: ActionItem[] }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <div ref={ref} className="relative">
      <Button
        variant="outline"
        size="lg"
        className="h-10 w-full"
        onClick={() => setOpen((v) => !v)}
        type="button"
      >
        Actions
        <ChevronDown className="ml-2 size-4" />
      </Button>
      {open && (
        <div className="absolute bottom-full left-0 z-50 mb-1 w-full overflow-hidden rounded-[8px] border border-[#e5e5e5] bg-white shadow-lg">
          {items.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => { setOpen(false); item.handler(); }}
              className={cn(
                'w-full px-4 py-3 text-left text-[13px] transition-colors hover:bg-[#f5f5f5]',
                item.danger ? 'text-[#eb0000]' : 'text-[#333]',
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

type MemberAction = {
  label: string;
  change: (userId: string) => Promise<unknown>;
  done: string;
  confirm?: boolean;
  danger?: boolean;
  leaves?: boolean;
};

function memberActions(member: TenantMember): MemberAction[] {
  return [
    member.status === 'Active'
      ? { label: 'Suspend member', change: suspendTenantUser, done: 'Member suspended.' }
      : { label: 'Activate member', change: activateTenantUser, done: 'Member activated.' },
    ...(member.locked
      ? [{ label: 'Unlock account', change: unlockTenantUser, done: 'Account unlocked.' }]
      : []),
    { label: 'Force password reset', change: forcePasswordResetTenantUser, done: 'The member must set a new password.' },
    { label: 'Reset MFA', change: resetMfaTenantUser, done: 'MFA reset.', confirm: true },
    { label: 'Revoke all sessions', change: revokeSessionsTenantUser, done: 'All sessions signed out.', confirm: true },
    { label: 'Migrate to customer', change: migrateTenantUserToCustomer, done: 'Account moved to customer.', confirm: true },
    { label: 'Delete member', change: deleteTenantUser, done: 'Member deleted.', confirm: true, danger: true, leaves: true },
  ];
}

/** Church Admin "Member Overview" slide-over. */
export function MemberOverview({ id }: { id?: string }) {
  const router = useRouter();
  const leave = useLeave();
  const back = '/ministry/members';
  const member = useLoad(
    useCallback(async () => {
      const found = (await getTenantMembers()).find((m) => m.id === id);
      if (!found) throw new Error('Member not found');
      return found;
    }, [id])
  );
  const roles = useLoad(
    useCallback(async () => {
      const [all, assigned] = await Promise.all([getTenantRoles(), getTenantUserRoleIds(id ?? '')]);
      return all.filter((r) => assigned.includes(String(r.id))).map((r) => String(r.name ?? r.code));
    }, [id])
  );
  const [confirming, setConfirming] = useState<MemberAction | null>(null);
  const { runWithStepUp, stepUpDialog } = useStepUp();

  async function run(action: MemberAction, userId: string) {
    try {
      await runWithStepUp(
        () => action.change(userId),
        () => {
          toast.success(action.done);
          if (action.leaves) leave(back);
          else member.reload();
        }
      );
    } catch (e) {
      toast.error(e instanceof Error ? e.message : `${action.label} failed.`);
    }
  }

  const record = member.data;

  return (
    <SheetPage
      className="w-full max-w-[665px]!"
      backLink={back}
      title="Member overview"
    >
      <div className="flex h-full w-full flex-col gap-6 overflow-y-auto px-6 pt-[64px] pb-10 md:px-[60px]">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => leave(back)}
            aria-label="Go back"
            className="text-black transition-opacity hover:opacity-70"
          >
            <ArrowLeft className="size-6" />
          </button>
          <h1 className="text-page-title text-brand-blue">
            Member Overview
          </h1>
        </div>

        {member.failed ? (
          <LoadError message="This member could not be loaded." onRetry={member.reload} />
        ) : !record ? (
          <p role="status" className="text-[13px] text-brand-gray-500">Loading member…</p>
        ) : (
          <>
            <div className="flex items-center gap-3">
              <Image
                src="/auth/infinity-blue.svg"
                alt=""
                width={44}
                height={44}
                className="size-11 rounded-full"
              />
              <div>
                <p className="text-[10px] text-brand-gray-500">Member Name:</p>
                <p className="text-[20px] font-bold text-brand-blue">
                  {record.name}
                </p>
                <p className="flex items-center gap-1.5 text-[12px] text-brand-gray-500">
                  {record.joinedAt ? `Joined ${record.joinedAt}` : ''}
                  <span className="inline-flex items-center gap-1">
                    <span className={cn(
                      'size-2 rounded-full',
                      record.status === 'Active' ? 'bg-[#34a853]' : 'bg-[#eb0000]'
                    )} />
                    {record.status}
                  </span>
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-5">
              <SectionHeading>Member Information</SectionHeading>
              <ReadonlyField label="Full Name*" value={record.name} />
              <ReadonlyField label="Email Address*" value={record.email} />
              <ReadonlyField label="Phone number" value={record.phone} />
              <ReadonlyField label="Status" value={record.locked ? `${record.status} (locked)` : record.status} />
              <ReadonlyField label="Date joined" value={record.joinedAt} />
              {roles.failed ? (
                <LoadError message="Roles could not be loaded." onRetry={roles.reload} />
              ) : roles.data && roles.data.length > 0 ? (
                <ReadonlyField label="Roles" value={roles.data.join(', ')} />
              ) : null}
            </div>
          </>
        )}

        <div className="flex flex-col gap-3">
          {record && (
            <>
              <Button
                size="lg"
                className="h-10 w-full"
                onClick={() => router.push(`${back}/${record.id}/edit`)}
              >
                Edit Member
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="h-10 w-full"
                onClick={() => router.push(`${back}/${record.id}/contributions`)}
              >
                Contributions
              </Button>
              <ActionsMenu
                items={memberActions(record).map((action) => ({
                  label: action.label,
                  danger: action.danger,
                  handler: () => {
                    if (action.confirm) setConfirming(action);
                    else void run(action, record.id);
                  },
                }))}
              />
            </>
          )}
          <Button asChild size="lg" variant="outline" className="h-10 w-full">
            <button type="button" onClick={() => leave(back)}>
              Close
            </button>
          </Button>
        </div>
      </div>
      <ConfirmModal
        open={confirming !== null}
        title={confirming ? `${confirming.label}?` : undefined}
        description={confirming?.danger ? 'This cannot be undone.' : 'Please confirm before continuing.'}
        confirmLabel={confirming?.label}
        destructive={confirming?.danger}
        onOpenChange={(open) => { if (!open) setConfirming(null); }}
        onConfirm={() => {
          const action = confirming;
          setConfirming(null);
          if (action && record) void run(action, record.id);
        }}
      />
      {stepUpDialog}
    </SheetPage>
  );
}

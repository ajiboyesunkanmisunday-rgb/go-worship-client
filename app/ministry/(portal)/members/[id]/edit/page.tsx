'use client';

import { SectionHeading } from '@/components/shared/section-heading';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { SheetPage } from '@/components/ui/sheet-page';
import {
  StepUpMfaDialog,
  isStepUpChallenge,
  type StepUpMfaChallengeResponse,
} from '@/components/shared/step-up-mfa-dialog';
import { ArrowLeft, Pencil } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { FormEvent, use, useCallback, useEffect, useState } from 'react';
import {
  assignTenantUserRole,
  getTenantMember,
  getTenantRoles,
  getTenantUserRoleIds,
  updateTenantUser,
  type TenantMember,
  type TenantRole,
} from '@/lib/api/tenant';
import { toast } from 'sonner';

const back = '/ministry/members';

export default function MinistryEditMemberPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const [member, setMember] = useState<TenantMember | null>(null);
  const [memberFailed, setMemberFailed] = useState(false);
  const [roles, setRoles] = useState<{ all: TenantRole[]; assignedIds: string[] } | null>(null);
  const [rolesFailed, setRolesFailed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [addingRoleId, setAddingRoleId] = useState<string | null>(null);
  const [verification, setVerification] = useState<{
    challenge: StepUpMfaChallengeResponse;
    onVerified: () => void;
  } | null>(null);

  const loadRoles = useCallback(() => {
    Promise.all([getTenantRoles(), getTenantUserRoleIds(id)])
      .then(([all, assignedIds]) => setRoles({ all, assignedIds }))
      .catch(() => setRolesFailed(true));
  }, [id]);

  useEffect(() => {
    getTenantMember(id).then((found) => (found ? setMember(found) : setMemberFailed(true)));
    loadRoles();
  }, [id, loadRoles]);

  /** Runs a change, asking for the verification code first when the API requires one. */
  const apply = async (change: () => Promise<unknown>, onDone: () => void, failure: string) => {
    try {
      const result = await change();
      if (isStepUpChallenge(result)) setVerification({ challenge: result, onVerified: onDone });
      else onDone();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : failure);
    }
  };

  const addRole = async (roleId: string) => {
    setAddingRoleId(roleId);
    await apply(
      () => assignTenantUserRole(id, roleId),
      () => {
        toast.success('Role added.');
        loadRoles();
      },
      'Could not add the role.'
    );
    setAddingRoleId(null);
  };

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const displayName = String(new FormData(e.currentTarget).get('name') ?? '').trim();
    setSubmitting(true);
    await apply(
      () => updateTenantUser(id, { displayName }),
      () => {
        toast.success('Member updated.');
        router.push(`${back}/${id}`);
      },
      'Could not update the member.'
    );
    setSubmitting(false);
  };

  return (
    <SheetPage className="w-full max-w-[665px]!" backLink={back} title="Edit Member">
      <div className="flex h-full w-full flex-col gap-6 overflow-y-auto px-6 pt-[64px] pb-10 md:px-[60px]">
        <button
          type="button"
          onClick={() => router.push(`${back}/${id}`)}
          aria-label="Go back"
          className="w-fit text-black transition-opacity hover:opacity-70"
        >
          <ArrowLeft className="size-6" />
        </button>

        <div className="text-center">
          <h1 className="text-[24px] font-bold">Edit Member</h1>
          <p className="mt-1 text-[13px] text-brand-gray-500">
            Change the member&apos;s name or give them another role.
          </p>
        </div>

        {memberFailed ? (
          <p role="alert" className="text-center text-[14px] text-[#eb0000]">
            This member could not be loaded. Go back and try again.
          </p>
        ) : !member ? (
          <p role="status" className="text-center text-[14px] text-brand-gray-500">
            Loading member…
          </p>
        ) : (
          <form className="flex flex-col gap-5" onSubmit={onSubmit}>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="name" className="text-[13px] font-medium text-[#333]">
                Full Name&#42;
              </label>
              <div className="relative">
                <Input id="name" name="name" defaultValue={member.name} className="h-10 pr-9" required />
                <Pencil className="pointer-events-none absolute right-3 top-1/2 size-3.5 -translate-y-1/2 text-brand-gray-400" />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="email" className="text-[13px] font-medium text-[#333]">
                Email Address
              </label>
              <Input id="email" type="email" value={member.email} className="h-10" disabled readOnly />
              <p className="text-[12px] text-brand-gray-500">The email address cannot be changed.</p>
            </div>

            <Button size="lg" type="submit" className="mt-1 h-10 w-full" disabled={submitting}>
              {submitting ? 'Saving…' : 'Save Changes'}
            </Button>
            <Button asChild size="lg" variant="outline" className="h-10 w-full">
              <button type="button" onClick={() => router.push(`${back}/${id}`)}>
                Cancel
              </button>
            </Button>
          </form>
        )}

        <div className="mt-6 flex flex-col gap-3">
          <SectionHeading>Roles</SectionHeading>
          {rolesFailed ? (
            <p role="alert" className="text-[13px] text-[#eb0000]">
              Roles could not be loaded. Reload the page to try again.
            </p>
          ) : !roles ? (
            <p role="status" className="text-[13px] text-brand-gray-500">
              Loading roles…
            </p>
          ) : (
            <>
              <p className="text-[12px] text-brand-gray-500">
                Highlighted roles are assigned. Select another to add it. Removing a role is not
                available yet.
              </p>
              <div className="flex flex-wrap gap-2">
                {roles.all.map((role) => {
                  const roleId = String(role.id ?? '');
                  const assigned = roles.assignedIds.includes(roleId);
                  return (
                    <button
                      key={roleId}
                      type="button"
                      disabled={assigned || addingRoleId !== null}
                      aria-pressed={assigned}
                      onClick={() => void addRole(roleId)}
                      className={`rounded-full px-3 py-1.5 text-[12px] font-medium transition-colors ${assigned ? 'bg-brand-blue text-white' : 'bg-[#f2f2f2] text-[#333] hover:bg-[#e6e6e6] disabled:opacity-50'}`}
                    >
                      {String(role.name ?? role.code ?? roleId)}
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>

      {verification && (
        <StepUpMfaDialog
          challenge={verification.challenge}
          onSuccess={() => {
            setVerification(null);
            verification.onVerified();
          }}
          onClose={() => setVerification(null)}
        />
      )}
    </SheetPage>
  );
}

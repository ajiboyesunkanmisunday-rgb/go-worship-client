'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { StepUpMfaDialog, isStepUpChallenge, type StepUpMfaChallengeResponse } from '@/components/shared/step-up-mfa-dialog';
import { UnavailableNotice, isUnavailableError } from '@/components/shared/unavailable-notice';
import { ApiError } from '@/lib/api/client';
import { getTenantRoles, inviteTenantStaff, type TenantRole } from '@/lib/api/tenant';
import { byRank } from '@/lib/platform-roles';

const FIELD = 'h-[40px] rounded-[8px] border border-[#ddd] bg-white px-3 text-[13px] outline-none focus:border-brand-blue';
const LABEL = 'flex flex-col gap-1.5 text-[12px] font-medium text-[#333]';

function errorCode(error: unknown): string {
  if (!(error instanceof ApiError) || typeof error.body !== 'object' || error.body === null) return '';
  return String((error.body as { code?: unknown }).code ?? '');
}

export default function InviteStaffPage() {
  const [roles, setRoles] = useState<TenantRole[]>([]);
  const [loading, setLoading] = useState(true);
  const [unavailable, setUnavailable] = useState(false);
  const [busy, setBusy] = useState(false);
  const [needsMfaSetup, setNeedsMfaSetup] = useState(false);
  const [challenge, setChallenge] = useState<StepUpMfaChallengeResponse | null>(null);
  const [formKey, setFormKey] = useState(0);

  useEffect(() => {
    getTenantRoles()
      .then(setRoles)
      .catch((e: unknown) => {
        if (isUnavailableError(e)) setUnavailable(true);
        else toast.error(e instanceof Error ? e.message : 'Could not load roles.');
      })
      .finally(() => setLoading(false));
  }, []);

  const eligible = byRank(roles.filter((r) => r.active !== false && r.authorityScope === 'TENANT' && r.code && r.code !== 'TENANT_ADMIN'));

  function finished() {
    setChallenge(null);
    setFormKey((value) => value + 1);
    toast.success('Staff account created. Activation instructions have been sent.');
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const data = new FormData(event.currentTarget);
    setBusy(true);
    setNeedsMfaSetup(false);
    try {
      const result = await inviteTenantStaff({
        email: String(data.get('email')).trim(),
        username: String(data.get('username')).trim(),
        displayName: String(data.get('displayName')).trim(),
        phone: String(data.get('phone') ?? '').trim(),
        roleCode: String(data.get('roleCode')),
      });
      if (isStepUpChallenge(result)) {
        setChallenge(result);
        return;
      }
      finished();
    } catch (e) {
      if (errorCode(e) === 'MFA_ENROLLMENT_REQUIRED') setNeedsMfaSetup(true);
      else toast.error(e instanceof Error ? e.message : 'Could not invite the staff member.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <div>
        <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-brand-gray-500">ACCESS ADMINISTRATION</p>
        <h1 className="text-[26px] font-bold lg:text-[32px]">Invite a staff member</h1>
        <p className="mt-1 text-[14px] text-brand-gray-500">
          Staff use a tenant role such as Manager or Support. Platform roles and Tenant Administrator cannot be chosen here.
        </p>
      </div>

      {unavailable && (
        <UnavailableNotice title="Staff invitations are not available yet">
          The platform API running on this server does not include staff invitations, so they cannot be sent from here.
        </UnavailableNotice>
      )}
      {needsMfaSetup && (
        <UnavailableNotice title="Set up two-step verification first">
          This invitation needs your account to have two-step verification.{' '}
          <Link href="/ministry/security/mfa" className="font-semibold underline">Open security settings</Link>
        </UnavailableNotice>
      )}

      {!unavailable && (
        <form key={formKey} onSubmit={(e) => void handleSubmit(e)} aria-busy={busy} className="grid gap-4 rounded-[14px] bg-white p-6 md:grid-cols-2">
          <label className={LABEL}>
            Email
            <input name="email" type="email" required maxLength={180} className={FIELD} />
          </label>
          <label className={LABEL}>
            Username
            <input name="username" required maxLength={150} className={FIELD} />
          </label>
          <label className={LABEL}>
            Display name
            <input name="displayName" required maxLength={150} className={FIELD} />
          </label>
          <label className={LABEL}>
            Phone
            <input name="phone" type="tel" maxLength={40} className={FIELD} />
          </label>
          <label className={`${LABEL} md:col-span-2`}>
            Staff role
            <select name="roleCode" required defaultValue="" className={FIELD}>
              <option value="" disabled>{loading ? 'Loading roles…' : 'Select a tenant role'}</option>
              {eligible.map((role) => <option key={role.code} value={role.code}>{role.name ?? role.code}</option>)}
            </select>
          </label>
          <div className="md:col-span-2">
            <button
              type="submit"
              disabled={busy || loading || eligible.length === 0}
              className="h-[40px] rounded-[8px] bg-brand-blue px-5 text-[13px] font-medium text-white hover:opacity-90 disabled:opacity-50"
            >
              {busy ? 'Creating invitation…' : 'Invite staff member'}
            </button>
            {!loading && eligible.length === 0 && (
              <p className="mt-2 text-[12px] text-brand-gray-500">No tenant roles are available to assign.</p>
            )}
          </div>
        </form>
      )}

      {challenge && (
        <StepUpMfaDialog challenge={challenge} onSuccess={finished} onClose={() => setChallenge(null)} />
      )}
    </div>
  );
}

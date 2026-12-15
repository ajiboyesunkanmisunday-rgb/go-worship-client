'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { assignSystemUserRole, getSystemRoles, getSystemUser, statusLabel, type SystemRole, type SystemUser } from '@/lib/api/system';
import { forgotPassword, getSessionRoles } from '@/lib/api/auth';
import { useStepUp } from '@/components/ministry/use-step-up';
import { grantablePlatformRoles, isSystemCreated } from '@/lib/platform-roles';
import { executeRecaptcha } from '@/lib/recaptcha';
import { ArrowLeft, Mail } from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

const ROLE_STYLE: Record<string, string> = {
  'Super Admin': 'bg-[#fde8e8] text-[#eb0000]',
  Admin:         'bg-[#fff4e5] text-[#ff8d28]',
  Support:       'bg-brand-blue/10 text-brand-blue',
  Auditor:       'bg-[#f2f2f2] text-[#555]',
};

const yesNo = (value?: boolean) => (value === undefined ? '' : value ? 'Yes' : 'No');

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-[#f2f2f2] py-3 last:border-0">
      <span className="text-[13px] text-brand-gray-500">{label}</span>
      <span className="text-right text-[13px] font-medium text-[#333]">{value || '—'}</span>
    </div>
  );
}

export default function SystemPlatformUserDetailPage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const back = '/system/platform-users';
  const [user, setUser] = useState<SystemUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [grantable, setGrantable] = useState<SystemRole[]>([]);
  const [chosenRole, setChosenRole] = useState('');
  const { runWithStepUp, stepUpDialog } = useStepUp();

  const load = useCallback(() => {
    if (!id) return Promise.resolve();
    return getSystemUser(id)
      .then(setUser)
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    // Without the roles the page still shows the user, only without the option to add one.
    Promise.all([getSystemRoles(), getSessionRoles()])
      .then(([list, held]) => setGrantable(grantablePlatformRoles(list, held)))
      .catch(() => setGrantable([]));
  }, []);

  const handleAssignRole = async () => {
    if (!user || !chosenRole) return;
    setBusy(true);
    try {
      await runWithStepUp(
        () => assignSystemUserRole(user.id, chosenRole),
        () => {
          toast.success('The role has been added.');
          setChosenRole('');
          void load();
        }
      );
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Could not add the role.');
    } finally {
      setBusy(false);
    }
  };

  const handleResetPassword = async () => {
    if (!user?.email) return;
    setBusy(true);
    try {
      const token = await executeRecaptcha('forgot_password');
      if (!token) { toast.error('Security check failed.'); return; }
      await forgotPassword(user.email, token);
      toast.success(`Password reset email sent to ${user.email}.`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Could not send reset email.');
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col gap-5">
        <p className="py-20 text-center text-[14px] text-brand-gray-500">Loading…</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex flex-col gap-5">
        <button type="button" onClick={() => router.push(back)} className="flex items-center gap-2 text-[13px] text-brand-gray-500 hover:opacity-70">
          <ArrowLeft className="size-4" /> Back
        </button>
        <p className="py-10 text-center text-[14px] text-brand-gray-500">User not found.</p>
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-[720px] flex-col gap-6">
      <div className="flex items-center gap-3">
        <button type="button" onClick={() => router.push(back)} aria-label="Go back" className="text-black transition-opacity hover:opacity-70">
          <ArrowLeft className="size-6" />
        </button>
        <h1 className="text-[22px] font-bold">Platform User Details</h1>
      </div>

      <div className="rounded-[16px] bg-white p-6 shadow-sm">
        <div className="mb-6 flex items-center gap-4">
          <span className="flex size-14 items-center justify-center rounded-full bg-brand-blue/10 text-[22px] font-bold text-brand-blue">
            {(user.name || user.email || '?').slice(0, 1).toUpperCase()}
          </span>
          <div>
            <p className="text-[18px] font-bold">{user.name || '—'}</p>
            <p className="text-[13px] text-brand-gray-500">{user.email}</p>
          </div>
          <span className={cn('ml-auto rounded-full px-3 py-1 text-[12px] font-medium', ROLE_STYLE[user.role] ?? 'bg-[#f2f2f2] text-[#555]')}>
            {user.role}
          </span>
        </div>

        <div className="flex flex-col">
          <InfoRow label="Status" value={user.status} />
          <InfoRow label="Email" value={user.email} />
          <InfoRow label="Last Login" value={user.lastLogin || 'Never'} />
          <InfoRow label="Account Created" value={user.createdAt} />
          <InfoRow label="Username" value={user.username} />
          <InfoRow label="Locked" value={yesNo(user.locked)} />
          <InfoRow label="Two-factor sign-in" value={user.mfaEnabled ? statusLabel(user.mfaMethod || 'ON') : yesNo(user.mfaEnabled)} />
          <InfoRow label="Must change password" value={yesNo(user.passwordChangeRequired)} />
          <InfoRow label="Created by" value={user.createdBy} />
          <InfoRow label="Last updated" value={user.updatedAt} />
          {user.roles.length > 0 && (
            <div className="flex items-start justify-between gap-4 border-b border-[#f2f2f2] py-3 last:border-0">
              <span className="text-[13px] text-brand-gray-500">Roles</span>
              <div className="flex flex-wrap justify-end gap-1.5">
                {user.roles.map((r) => (
                  <span key={r} className="rounded-full bg-brand-blue/10 px-2 py-0.5 text-[11px] text-brand-blue">{r}</span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {(() => {
        const addable = grantable.filter((role) => role.code && !user.roleCodes.includes(role.code));
        if (isSystemCreated(user.roleCodes)) {
          return (
            <p className="rounded-[12px] bg-white p-4 text-[13px] text-brand-gray-500 shadow-sm">
              This account is created by the system. Its roles cannot be changed here.
            </p>
          );
        }
        if (!addable.length) return null;
        return (
          <div className="flex flex-col gap-3 rounded-[16px] bg-white p-6 shadow-sm">
            <div>
              <h2 className="text-[15px] font-bold">Add a role</h2>
              <p className="mt-1 text-[12px] text-brand-gray-500">
                You can give only roles ranked below your own. A role can be added but not removed.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <select
                aria-label="Role to add"
                value={chosenRole}
                onChange={(e) => setChosenRole(e.target.value)}
                className="h-[42px] min-w-[220px] rounded-[8px] border border-[#ddd] bg-white px-3 text-[13px]"
              >
                <option value="">Choose a role</option>
                {addable.map((role) => (
                  <option key={role.id} value={role.id}>{role.name ?? role.code}</option>
                ))}
              </select>
              <button
                type="button"
                disabled={busy || !chosenRole}
                onClick={() => void handleAssignRole()}
                className="h-[42px] rounded-[8px] bg-brand-blue px-5 text-[13px] font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
              >
                Add role
              </button>
            </div>
          </div>
        );
      })()}

      {stepUpDialog}

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          disabled={busy}
          onClick={() => void handleResetPassword()}
          className="flex h-[42px] items-center gap-2 rounded-[8px] border border-[#ddd] px-5 text-[13px] font-medium text-[#333] transition-colors hover:bg-[#f5f5f5] disabled:opacity-50"
        >
          <Mail className="size-4" />
          Reset Password
        </button>
      </div>
    </div>
  );
}

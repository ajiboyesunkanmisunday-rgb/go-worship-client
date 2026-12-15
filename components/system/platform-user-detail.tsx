'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { getSystemPermissions, getSystemRolePermissions, getSystemRoles, getSystemUser, statusLabel, type SystemUser } from '@/lib/api/system';
import { permissionIdsOf } from '@/lib/api/role-permissions';
import { forgotPassword } from '@/lib/api/auth';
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

/** One platform user's details and permissions, with the password reset. Shown as a page or inside a pop-up. */
export function PlatformUserDetail({ id, inDialog = false }: { id: string; inDialog?: boolean }) {
  const router = useRouter();
  const back = '/system/platform-users';
  const [user, setUser] = useState<SystemUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [permissions, setPermissions] = useState<string[] | null>(null);

  useEffect(() => {
    if (!id) return;
    getSystemUser(id)
      .then(setUser)
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    if (!user) return;
    // The user record holds no permissions; they come from the user's roles.
    Promise.all([getSystemRoles(), getSystemPermissions()])
      .then(async ([roles, all]) => {
        const held = roles.filter((role) => role.id && role.code && user.roleCodes.includes(role.code));
        const ids = new Set<string>();
        for (const role of held) {
          permissionIdsOf(await getSystemRolePermissions(role.id!)).forEach((permissionId) => ids.add(permissionId));
        }
        const names = all.flatMap((p) => (ids.has(String(p.id ?? p.code)) ? [String(p.name ?? p.code)] : []));
        setPermissions(names.sort((x, y) => x.localeCompare(y)));
      })
      .catch(() => setPermissions(null));
  }, [user]);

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
        {!inDialog && (
          <button type="button" onClick={() => router.push(back)} className="flex items-center gap-2 text-[13px] text-brand-gray-500 hover:opacity-70">
            <ArrowLeft className="size-4" /> Back
          </button>
        )}
        <p className="py-10 text-center text-[14px] text-brand-gray-500">User not found.</p>
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-[720px] flex-col gap-6">
      {!inDialog && (
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => router.push(back)} aria-label="Go back" className="text-black transition-opacity hover:opacity-70">
            <ArrowLeft className="size-6" />
          </button>
          <h1 className="text-[22px] font-bold">Platform User Details</h1>
        </div>
      )}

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

      {permissions && (
        <div className="rounded-[16px] bg-white p-6 shadow-sm">
          <h2 className="text-[15px] font-bold">Permissions</h2>
          <p className="mt-1 text-[12px] text-brand-gray-500">
            Given by the user&apos;s roles. Roles cannot be changed here.
          </p>
          {permissions.length === 0 ? (
            <p className="mt-3 text-[13px] text-brand-gray-500">No permissions.</p>
          ) : (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {permissions.map((name) => (
                <span key={name} className="rounded-full bg-brand-blue/10 px-2 py-0.5 text-[11px] text-brand-blue">{name}</span>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          disabled={busy}
          onClick={() => void handleResetPassword()}
          className="flex h-10 items-center gap-2 rounded-[8px] border border-[#ddd] px-5 text-[13px] font-medium text-[#333] transition-colors hover:bg-[#f5f5f5] disabled:opacity-50"
        >
          <Mail className="size-4" />
          Reset Password
        </button>
      </div>
    </div>
  );
}

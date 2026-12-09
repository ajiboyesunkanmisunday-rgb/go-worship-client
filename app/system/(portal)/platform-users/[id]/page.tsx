'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { getSystemUser, type SystemUser } from '@/lib/api/system';
import { forgotPassword } from '@/lib/api/auth';
import { executeRecaptcha } from '@/lib/recaptcha';
import { ArrowLeft, Mail } from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

function mapRoleCode(code: string): string {
  switch (code.toUpperCase()) {
    case 'SUPER_SYSTEM_ADMIN':
    case 'SUPER_ADMIN':     return 'Super Admin';
    case 'SYSTEM_ADMIN':
    case 'SYSTEM':          return 'Admin';
    case 'SYSTEM_SUPPORT':  return 'Support';
    case 'SYSTEM_AUDITOR':  return 'Auditor';
    default:                return code || 'Admin';
  }
}

const ROLE_STYLE: Record<string, string> = {
  'Super Admin': 'bg-[#fde8e8] text-[#eb0000]',
  Admin:         'bg-[#fff4e5] text-[#ff8d28]',
  Support:       'bg-[#e9f0ff] text-brand-blue',
  Auditor:       'bg-[#f2f2f2] text-[#555]',
};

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
  const [roleCodes, setRoleCodes] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    getSystemUser(id)
      .catch(() => null)
      .then((u) => {
        if (!u) return;
        const raw = u as SystemUser & { displayName?: string; userType?: string; lastActivityAt?: string; roleCodes?: string[] };
        const roleCode = Array.isArray(raw.roleCodes) && raw.roleCodes.length ? raw.roleCodes[0] : raw.userType ?? '';
        setUser({
          id: raw.id,
          name: raw.displayName || raw.name || raw.email || '',
          email: raw.email,
          role: raw.role || mapRoleCode(roleCode),
          status: ((raw.status as string) === 'ACTIVE' ? 'Active' : (raw.status as string) === 'INACTIVE' ? 'Inactive' : raw.status) as 'Active' | 'Inactive',
          lastLogin: raw.lastLogin || raw.lastActivityAt || '',
          createdAt: raw.createdAt ? new Date(raw.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : '',
        });
        if (Array.isArray(raw.roleCodes)) setRoleCodes(raw.roleCodes.map(mapRoleCode));
      })
      .finally(() => setLoading(false));
  }, [id]);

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
          <span className="flex size-14 items-center justify-center rounded-full bg-[#e9f0ff] text-[22px] font-bold text-brand-blue">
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
          {roleCodes.length > 0 && (
            <div className="flex items-start justify-between gap-4 border-b border-[#f2f2f2] py-3 last:border-0">
              <span className="text-[13px] text-brand-gray-500">Roles</span>
              <div className="flex flex-wrap justify-end gap-1.5">
                {roleCodes.map((r) => (
                  <span key={r} className="rounded-full bg-[#e9f0ff] px-2 py-0.5 text-[11px] text-brand-blue">{r}</span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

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

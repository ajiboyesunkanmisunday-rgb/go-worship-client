'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { SheetPage } from '@/components/ui/sheet-page';
import { ResultModal } from '@/components/system/result-modal';
import { StepUpMfaDialog, isStepUpChallenge } from '@/components/shared/step-up-mfa-dialog';
import type { StepUpMfaChallengeResponse } from '@/components/shared/step-up-mfa-dialog';
import { ArrowLeft } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { getSystemRoles, provisionSystemUser, type SystemRole, type SystemUserType } from '@/lib/api/system';
import { ApiError } from '@/lib/api/client';
import { getSessionRoles } from '@/lib/api/auth';
import { grantablePlatformRoles } from '@/lib/platform-roles';

// The API takes userType "SYSTEM" or "SYSTEM_ADMIN", and requires SYSTEM_ADMIN exactly when the role is System Administrator.
function userTypeFor(roleCodes: string[]): SystemUserType {
  return roleCodes.includes('SYSTEM_ADMIN') ? 'SYSTEM_ADMIN' : 'SYSTEM';
}

function Field({
  label,
  children,
}: {
  label: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-[13px] font-medium text-[#333]">{label}</label>
      {children}
    </div>
  );
}

/** System → Platform Users → Add new user (board 778:38441). */
export function UserForm() {
  const router = useRouter();
  const back = '/system/platform-users';

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [roles, setRoles] = useState<SystemRole[]>([]);
  const [roleCodes, setRoleCodes] = useState<string[]>([]);
  const [username, setUsername] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [challenge, setChallenge] = useState<StepUpMfaChallengeResponse | null>(null);
  const [enrollError, setEnrollError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([getSystemRoles(), getSessionRoles()])
      .then(([list, held]) => setRoles(grantablePlatformRoles(list, held)))
      .catch(() => toast.error('Could not load roles.'));
  }, []);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setEnrollError(null);
    if (!roleCodes.length) {
      toast.error('Choose at least one role.');
      return;
    }
    setSubmitting(true);
    try {
      const data = await provisionSystemUser({
        email: email.trim(),
        username: username.trim() || email.trim(),
        displayName: fullName.trim(),
        userType: userTypeFor(roleCodes),
        roleCodes,
        sendInviteEmail: true,
      });

      if (isStepUpChallenge(data)) {
        setChallenge(data);
        return;
      }
      const response = data as { ok?: boolean; message?: string } | null;
      if (response?.ok === false) {
        toast.error(response.message ?? 'The invitation could not be created.');
        return;
      }
      setResult(response?.message ?? 'The invitation has been sent.');
    } catch (e) {
      if (e instanceof ApiError && e.status === 403) {
        const code = (e.body as Record<string, unknown>)?.code;
        if (code === 'MFA_ENROLLMENT_REQUIRED') {
          setEnrollError(
            'Two-factor authentication is required to add platform users. Go to MFA & security to enable 2FA first.'
          );
          return;
        }
      }
      toast.error(e instanceof Error ? e.message : 'Failed to create user');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SheetPage
      className="w-full max-w-[665px]!"
      backLink={back}
      title="Add new user"
    >
      {/* Step-up MFA dialog */}
      {challenge && (
        <StepUpMfaDialog
          challenge={challenge}
          onSuccess={() => {
            setChallenge(null);
            setResult('The invitation has been sent.');
          }}
          onClose={() => setChallenge(null)}
        />
      )}

      <div className="flex h-full w-full flex-col gap-6 overflow-y-auto px-6 pt-[64px] pb-10 md:px-[60px]">
        <button
          type="button"
          onClick={() => router.push(back)}
          aria-label="Go back"
          className="w-fit text-black transition-opacity hover:opacity-70"
        >
          <ArrowLeft className="size-6" />
        </button>

        <div>
          <h1 className="text-[22px] font-bold text-brand-blue">Add new user</h1>
          <p className="mt-1 text-[13px] text-brand-gray-500">
            Invite a new user to the admin platform
          </p>
        </div>

        <form className="flex flex-col gap-5" onSubmit={handleSubmit}>
          <Field label={<>Full Name&#42;</>}>
            <Input
              className="h-[48px]"
              placeholder="Enter user full name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
            />
          </Field>

          <Field label={<>Email Address&#42;</>}>
            <Input
              type="email"
              className="h-[48px]"
              placeholder="Enter user email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </Field>

          <Field label="Username (if not the email address)">
            <Input className="h-[48px]" autoComplete="off" value={username} onChange={(e) => setUsername(e.target.value)} />
          </Field>

          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1 text-[13px] font-medium text-[#333]">Roles&#42;</legend>
            {roles.flatMap(({ code, name }) => (code ? [{ code, name }] : [])).map(({ code, name }) => (
              <label key={code} className="flex items-center gap-2 text-[14px]">
                <input
                  type="checkbox"
                  className="size-4 accent-brand-blue"
                  checked={roleCodes.includes(code)}
                  onChange={(e) =>
                    setRoleCodes((chosen) => (e.target.checked ? [...chosen, code] : chosen.filter((c) => c !== code)))
                  }
                />
                {name ?? code}
              </label>
            ))}
            <p className="text-[12px] text-brand-gray-500">
              You can give only roles ranked below your own. The Super System Administrator account is created by the system and cannot be added here.
            </p>
          </fieldset>

          {enrollError && (
            <div className="rounded-[10px] border border-amber-200 bg-amber-50 px-4 py-3 text-[14px] text-amber-700">
              {enrollError}
            </div>
          )}

          <Button
            size="lg"
            type="submit"
            disabled={submitting}
            className="mt-1 h-[52px] w-full"
          >
            {submitting ? 'Sending invite…' : 'Send Invite'}
          </Button>
        </form>

        <ResultModal
          variant="success"
          open={result !== null}
          onOpenChange={(v) => {
            if (!v) {
              setResult(null);
              router.push(back);
            }
          }}
          message={result ?? ''}
        />
      </div>
    </SheetPage>
  );
}

'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { GoogleSignInButton } from '@/components/auth/google-sign-in-button';
import { googleLogin, logout } from '@/lib/api/auth';
import { securityCheck, SECURITY_CHECK_FAILED } from '@/lib/recaptcha';
import { nextStepAfterSignIn } from '@/lib/sign-in-next-step';
import { noteSignIn } from '@/lib/sign-in-method';
import type { PortalKind } from '@/lib/portal';

type Props = {
  rememberMe?: boolean;
  nextPath?: string | null;
  mfaBasePath?: string;
  redirectTo?: string;
  portalKind?: PortalKind;
  onError: (message: string | null) => void;
};

/** Google's button for church members; it signs in, or creates the member's account on first use. */
export function GoogleMemberButton({
  rememberMe = false,
  nextPath = null,
  mfaBasePath = '/auth',
  redirectTo = '/dashboard',
  portalKind,
  onError,
}: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const handleCredential = async (idToken: string) => {
    onError(null);
    setBusy(true);
    try {
      const { passed, token } = await securityCheck('google_login');
      if (!passed) {
        onError(SECURITY_CHECK_FAILED);
        return;
      }
      const res = await googleLogin({ idToken, captchaToken: token, rememberMe });
      noteSignIn();
      const step = nextStepAfterSignIn(res, { mfaBasePath, nextPath, rememberMe, portalKind, redirectTo });
      if (step.kind === 'go') {
        router.push(step.href);
        return;
      }
      if (step.kind === 'denied') logout().catch(() => {});
      onError(step.message);
    } catch (e) {
      onError(e instanceof Error ? e.message : 'Google sign-in failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <GoogleSignInButton onCredential={handleCredential} />
      {busy && (
        <p role="status" className="w-full text-center text-[13px] text-brand-gray-500">
          Signing in…
        </p>
      )}
    </>
  );
}

'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { googleLogin, logout } from '@/lib/api/auth';
import { credentialFromMessage, newSignInState, signInWindowAddress } from '@/lib/google-central';
import type { PortalKind } from '@/lib/portal';
import { securityCheck, SECURITY_CHECK_FAILED } from '@/lib/recaptcha';
import { noteSignIn } from '@/lib/sign-in-method';
import { nextStepAfterSignIn } from '@/lib/sign-in-next-step';

type Props = {
  rememberMe?: boolean;
  nextPath?: string | null;
  mfaBasePath?: string;
  redirectTo?: string;
  portalKind?: PortalKind;
  onError: (message: string | null) => void;
};

// Letters of Google's own mark, drawn as Google's brand guidelines show it.
function GoogleMark() {
  return (
    <svg viewBox="0 0 48 48" className="size-[20px]" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}

/**
 * Google sign-in for church members. It opens the platform's own sign-in window,
 * because Google accepts only the platform's address, and finishes here with the
 * credential that window sends back. It signs in, or creates the member's
 * account on first use.
 */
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
  const stopWaiting = useRef<(() => void) | null>(null);

  useEffect(() => () => stopWaiting.current?.(), []);

  const signIn = async (idToken: string) => {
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

  const open = () => {
    onError(null);
    stopWaiting.current?.();
    const state = newSignInState();
    const popup = window.open(
      signInWindowAddress(window.location.origin, state),
      'gw-google',
      'popup,width=480,height=680'
    );
    if (!popup) {
      onError('Your browser blocked the Google window. Allow pop-ups for this site and try again.');
      return;
    }

    setBusy(true);
    let closedAt = 0;
    const onMessage = (event: MessageEvent) => {
      const idToken = credentialFromMessage(event, { source: popup, state });
      if (!idToken) return;
      stop();
      void signIn(idToken);
    };
    // The window may close right after it sends the credential, so allow a moment for the message to arrive.
    const timer = window.setInterval(() => {
      if (popup.closed && !closedAt) closedAt = Date.now();
      if (closedAt && Date.now() - closedAt > 1500) {
        stop();
        setBusy(false);
      }
    }, 500);
    const stop = () => {
      window.removeEventListener('message', onMessage);
      window.clearInterval(timer);
      stopWaiting.current = null;
    };
    window.addEventListener('message', onMessage);
    stopWaiting.current = stop;
  };

  return (
    <Button
      type="button"
      variant="outline"
      size="lg"
      className="h-[52px] w-full gap-3"
      onClick={open}
      disabled={busy}
    >
      <GoogleMark />
      {busy ? 'Waiting for Google…' : 'Continue with Google'}
    </Button>
  );
}

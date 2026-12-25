'use client';

import { useSyncExternalStore } from 'react';
import { GoogleSignInButton } from '@/components/auth/google-sign-in-button';
import { GOOGLE_CREDENTIAL_MESSAGE } from '@/lib/google-central';

type Props = {
  /** The church page that opened this window; the only address that receives the credential. */
  origin: string;
  host: string;
  state: string;
};

const never = () => () => {};

/** Shows Google's button and passes the credential back to the church page. */
export function GooglePopupBridge({ origin, host, state }: Props) {
  const opener = useSyncExternalStore(never, () => Boolean(window.opener), () => null);

  const send = (idToken: string) => {
    window.opener?.postMessage({ type: GOOGLE_CREDENTIAL_MESSAGE, state, idToken }, origin);
    window.close();
  };

  if (opener === false) {
    return (
      <p className="text-[15px] font-light">
        Open this window from the Continue with Google button on {host}.
      </p>
    );
  }

  return (
    <>
      <h1 className="text-page-title">Continue with Google</h1>
      <p className="text-[15px] font-light">Sign in to {host} with your Google account.</p>
      <GoogleSignInButton onCredential={send} nonce={state} />
    </>
  );
}

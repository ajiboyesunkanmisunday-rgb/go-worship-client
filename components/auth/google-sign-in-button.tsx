'use client';

import { useEffect, useRef, useState } from 'react';
import { renderGoogleButton } from '@/lib/google-identity';

/** Google's own sign-in button. `onCredential` receives the ID token. */
export function GoogleSignInButton({ onCredential, nonce }: { onCredential: (idToken: string) => void; nonce?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const handler = useRef(onCredential);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    handler.current = onCredential;
  });

  useEffect(() => {
    if (!box.current) return;
    renderGoogleButton(box.current, (idToken) => handler.current(idToken), nonce).catch(() => setFailed(true));
  }, [nonce]);

  if (failed) {
    return (
      <p role="alert" className="text-center text-[13px] text-brand-gray-500">
        Google sign-in could not load. Sign in with your email and password.
      </p>
    );
  }
  return <div ref={box} className="flex min-h-[44px] w-full justify-center" />;
}

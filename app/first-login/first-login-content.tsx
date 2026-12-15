'use client';

import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { consumeFirstLoginToken } from '@/lib/api/auth';

/** Where the person goes when the invitation link is spent: the temporary password in the email stays valid until it expires. */
function LinkSpent({ loginPath, reason }: { loginPath: string; reason: string }) {
  return (
    <>
      <h1 className="text-[28px] font-bold -tracking-[0.03em]">This link cannot be used again</h1>
      <p role="alert" className="mt-3 text-[15px] font-light text-brand-gray-600">
        {reason}
      </p>
      <p className="mt-3 text-[14px] font-light text-brand-gray-600">
        If you have not used the temporary password from your email yet, you can still try it on the sign-in page
        until it expires after 24 hours. After that, ask your administrator to send a new invitation.
      </p>
      <Button asChild size="lg" className="mt-6 w-full">
        <Link href={`${loginPath}?firstLogin=1`}>Go to sign in</Link>
      </Button>
    </>
  );
}

export function FirstLoginContent({ loginPath }: { loginPath: string }) {
  const params = useSearchParams();
  const router = useRouter();
  const token = params.get('token');

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!token) {
    return (
      <div className="mx-auto w-full max-w-[460px] rounded-[20px] bg-white p-10 shadow-sm">
        <p className="mb-5 inline-block rounded-full bg-brand-blue/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-widest text-brand-blue">
          Account activation
        </p>
        <LinkSpent loginPath={loginPath} reason="This invitation link is missing its access token." />
      </div>
    );
  }

  async function handleContinue() {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const data = await consumeFirstLoginToken(token!);
      const qs = new URLSearchParams({ firstLogin: '1' });
      if (data.tenantId) qs.set('tenant', data.tenantId);
      router.replace(`${data.loginPath}?${qs.toString()}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not reach the server. Please try again.');
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-[460px] rounded-[20px] bg-white p-10 shadow-sm">
      <p className="mb-5 inline-block rounded-full bg-brand-blue/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-widest text-brand-blue">
        Account activation
      </p>

      {error ? (
        <LinkSpent loginPath={loginPath} reason={error} />
      ) : (
        <>
          <h1 className="text-[28px] font-bold -tracking-[0.03em]">Verify your invitation</h1>
          <p className="mt-3 max-w-[380px] text-[15px] font-light text-brand-gray-600">
            Continue to verify your invitation, then enter the temporary password from your
            email. Nothing is used up until you continue, so you can open this link again if you are interrupted.
          </p>
          <Button
            size="lg"
            className="mt-8 w-full"
            onClick={handleContinue}
            disabled={busy}
          >
            {busy ? 'Verifying…' : 'Continue activation'}
          </Button>
        </>
      )}
    </div>
  );
}

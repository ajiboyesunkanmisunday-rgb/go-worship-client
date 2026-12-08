'use client';

import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { consumeFirstLoginToken } from '@/lib/api/auth';

export function FirstLoginContent() {
  const params = useSearchParams();
  const router = useRouter();
  const token = params.get('token');

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!token) {
    return (
      <div className="mx-auto w-full max-w-[460px] rounded-[20px] bg-white p-10 shadow-sm">
        <p className="mb-5 inline-block rounded-full bg-[#e9f0ff] px-3 py-1 text-[11px] font-semibold uppercase tracking-widest text-brand-blue">
          Account activation
        </p>
        <h1 className="text-[28px] font-bold -tracking-[0.03em]">Link no longer valid</h1>
        <p
          role="alert"
          className="mt-3 text-[15px] font-light text-brand-gray-600"
        >
          This invitation link is missing its access token.
        </p>
        <p className="mt-3 text-[14px] font-light text-brand-gray-600">
          These links are single-use and expire quickly. Ask your administrator to send a new
          invitation, or{' '}
          <Link href="/auth/login" className="font-semibold text-brand-blue hover:underline">
            sign in
          </Link>{' '}
          if you have already set a password.
        </p>
        <Button asChild size="lg" className="mt-6 h-[52px] w-full">
          <Link href="/auth/login">Go to sign in</Link>
        </Button>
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
      let loginBase: string;
      if (data.loginUrl) {
        loginBase = new URL(data.loginUrl, window.location.origin).pathname;
      } else if (!data.tenantId) {
        loginBase = '/system/login';
      } else {
        loginBase = '/auth/login';
      }
      router.replace(`${loginBase}?${qs.toString()}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not reach the server. Please try again.');
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-[460px] rounded-[20px] bg-white p-10 shadow-sm">
      <p className="mb-5 inline-block rounded-full bg-[#e9f0ff] px-3 py-1 text-[11px] font-semibold uppercase tracking-widest text-brand-blue">
        Account activation
      </p>

      {error ? (
        <>
          <h1 className="text-[28px] font-bold -tracking-[0.03em]">Link no longer valid</h1>
          <p
            role="alert"
            className={cn('mt-3 text-[15px] font-light text-brand-gray-600')}
          >
            {error}
          </p>
          <p className="mt-3 text-[14px] font-light text-brand-gray-600">
            These links are single-use and expire quickly. Ask your administrator to send a new
            invitation, or{' '}
            <Link href="/auth/login" className="font-semibold text-brand-blue hover:underline">
              sign in
            </Link>{' '}
            if you have already set a password.
          </p>
          <Button asChild size="lg" className="mt-6 h-[52px] w-full">
            <Link href="/auth/login">Go to sign in</Link>
          </Button>
        </>
      ) : (
        <>
          <h1 className="text-[28px] font-bold -tracking-[0.03em]">Verify your invitation</h1>
          <p className="mt-3 max-w-[380px] text-[15px] font-light text-brand-gray-600">
            Continue to verify your invitation, then enter the temporary credential from your
            email.
          </p>
          <Button
            size="lg"
            className="mt-8 h-[52px] w-full"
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

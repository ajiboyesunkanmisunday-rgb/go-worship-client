'use client';

import { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { AuthLayout } from '@/components/auth/layout';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { consumeFirstLoginToken } from '@/lib/api/auth';

/**
 * Landing page for the provisioning email link: /first-login?token=...
 *
 * Shows a confirmation button before consuming the single-use token.
 * The token is not marked as used in the database until the user clicks
 * "Continue to sign in", so refreshing this page does not burn the link.
 *
 * After the token is consumed the user is sent to the login page where they
 * enter the temporary password from the same email. A successful login that
 * returns PASSWORD_CHANGE_REQUIRED forwards them to /first-login/set-password.
 */
function FirstLoginInner() {
  const params = useSearchParams();
  const router = useRouter();
  const token = params.get('token');

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!token) {
    return (
      <AuthLayout imgAlt="Church">
        <div className="mx-auto flex w-full max-w-[460px] flex-col items-start gap-6 lg:items-center">
          <Image
            src="/auth/infinity-blue.svg"
            alt="Go Worship"
            width={64}
            height={22}
            className="h-[22px] w-[64px]"
          />
          <div className="flex flex-col items-start gap-4 text-left lg:items-center lg:text-center">
            <h1 className="text-[28px] font-bold -tracking-[0.03em] lg:text-[34px]">
              Link no longer valid
            </h1>
            <p
              role="alert"
              className={cn(
                'max-w-[380px] font-poppins text-[16px] font-light',
                'text-brand-gray-600'
              )}
            >
              This invitation link is missing its access token.
            </p>
            <p className="text-[15px] font-light">
              These links are single-use and expire quickly. Ask your
              administrator to send a new invitation, or{' '}
              <Link href="/auth/login" className="font-bold text-brand-orange">
                sign in
              </Link>{' '}
              if you have already set a password.
            </p>
            <Button asChild size="lg" className="h-[52px] w-full">
              <Link href="/auth/login">Go to sign in</Link>
            </Button>
          </div>
        </div>
      </AuthLayout>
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
      // Use the backend-supplied login URL when present. If absent, users with
      // no tenantId are system-level accounts that belong at /system/login.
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
    <AuthLayout imgAlt="Church">
      <div className="mx-auto flex w-full max-w-[460px] flex-col items-start gap-6 lg:items-center">
        <Image
          src="/auth/infinity-blue.svg"
          alt="Go Worship"
          width={64}
          height={22}
          className="h-[22px] w-[64px]"
        />

        {error ? (
          <div className="flex flex-col items-start gap-4 text-left lg:items-center lg:text-center">
            <h1 className="text-[28px] font-bold -tracking-[0.03em] lg:text-[34px]">
              Link no longer valid
            </h1>
            <p
              role="alert"
              className={cn(
                'max-w-[380px] font-poppins text-[16px] font-light',
                'text-brand-gray-600'
              )}
            >
              {error}
            </p>
            <p className="text-[15px] font-light">
              These links are single-use and expire quickly. Ask your
              administrator to send a new invitation, or{' '}
              <Link href="/auth/login" className="font-bold text-brand-orange">
                sign in
              </Link>{' '}
              if you have already set a password.
            </p>
            <Button asChild size="lg" className="h-[52px] w-full">
              <Link href="/auth/login">Go to sign in</Link>
            </Button>
          </div>
        ) : (
          <div className="flex w-full flex-col items-start gap-6 text-left lg:items-center lg:text-center">
            <div className="flex flex-col items-start gap-3 lg:items-center">
              <h1 className="text-[28px] font-bold -tracking-[0.03em] lg:text-[34px]">
                Your invitation is ready
              </h1>
              <p className="max-w-[360px] font-poppins text-[16px] font-light">
                Click the button below to verify your link. You will be asked to
                sign in with the temporary password included in your invitation
                email.
              </p>
            </div>

            <Button
              size="lg"
              className="h-[52px] w-full"
              onClick={handleContinue}
              disabled={busy}
            >
              {busy ? 'Verifying…' : 'Continue to sign in'}
            </Button>

            <p className="text-[13px] font-light text-brand-gray-600">
              Already set a password?{' '}
              <Link href="/auth/login" className="font-bold text-brand-orange">
                Sign in
              </Link>
            </p>
          </div>
        )}
      </div>
    </AuthLayout>
  );
}

export default function FirstLoginPage() {
  return (
    <Suspense fallback={null}>
      <FirstLoginInner />
    </Suspense>
  );
}

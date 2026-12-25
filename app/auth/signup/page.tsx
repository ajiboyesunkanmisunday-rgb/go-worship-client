'use client';

import { AuthShell } from '@/components/auth/auth-shell';
import { GoogleMemberButton } from '@/components/auth/google-member-button';
import { Button } from '@/components/ui/button';
import { FormAlert } from '@/components/ui/form-alert';
import { MessageIcon } from '@/icons/message';
import { GOOGLE_CLIENT_ID } from '@/lib/google-identity';
import { googleOffered } from '@/lib/member-google';
import { useSiteContext } from '@/lib/site-context';
import { welcomeLine } from '@/lib/welcome-line';
import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';

export default function SignupPage() {
  const { context } = useSiteContext();
  const [googleError, setGoogleError] = useState<string | null>(null);
  const showGoogle = googleOffered(context, GOOGLE_CLIENT_ID);
  return (
    <AuthShell>
      <div className="mx-auto flex w-full max-w-[460px] flex-col gap-6">
        <Image
          src="/auth/infinity-blue.svg"
          alt="Go Worship"
          width={64}
          height={22}
          className="h-[22px] w-[64px]"
        />

        <div className="flex flex-col gap-2">
          <h1 className="text-page-title">
            Create a free members account
          </h1>
          <p className="max-w-[320px] text-[16px] font-light lg:text-[17px]">
            {welcomeLine(context)}
          </p>
        </div>

        <div className="flex flex-col gap-5">
          <div className={showGoogle ? 'grid gap-3 sm:grid-cols-2' : undefined}>
            <Button asChild size="lg" className="h-[52px] w-full gap-3">
              <Link href="/auth/signup/account-details">
                <MessageIcon color="#ffffff" className="size-[20px]" />
                Continue with Email
              </Link>
            </Button>
            {showGoogle && (
              <div className="flex min-h-[52px] flex-col items-center justify-center">
                <GoogleMemberButton onError={setGoogleError} />
              </div>
            )}
          </div>
          {googleError && <FormAlert variant="error">{googleError}</FormAlert>}

          <p className="text-[15px] font-light">
            Already have a Go worship account?{' '}
            <Link href="/auth/login" className="font-bold text-brand-orange">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </AuthShell>
  );
}

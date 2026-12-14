'use client';

import { AuthShell } from '@/components/auth/auth-shell';
import { Button } from '@/components/ui/button';
import { MessageIcon } from '@/icons/message';
import { useSiteContext } from '@/lib/site-context';
import { welcomeLine } from '@/lib/welcome-line';
import Image from 'next/image';
import Link from 'next/link';

export default function SignupPage() {
  const { context } = useSiteContext();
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
          <h1 className="text-[28px] font-bold -tracking-[0.03em] lg:text-[40px]">
            Create a free account
          </h1>
          <p className="max-w-[320px] font-poppins text-[16px] font-light lg:text-[17px]">
            {welcomeLine(context)}
          </p>
        </div>

        <div className="flex flex-col gap-5">
          <Button asChild size="lg" className="h-[52px] w-full gap-3">
            <Link href="/auth/signup/choose-account">
              <MessageIcon color="#ffffff" className="size-[20px]" />
              Continue with Email
            </Link>
          </Button>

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

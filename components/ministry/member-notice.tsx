'use client';

import Link from 'next/link';
import { UnavailableNotice } from '@/components/shared/unavailable-notice';
import { useSignOut } from '@/components/shared/use-sign-out';

/** Shown instead of the church portal to someone signed in with a member account. */
export function MemberNotice() {
  const signOut = useSignOut();

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-[460px] flex-col justify-center gap-4 p-6">
      <UnavailableNotice title="This page is for church administrators">
        You are signed in with a member account.
      </UnavailableNotice>
      <Link
        href="/dashboard"
        className="rounded-full bg-brand-blue px-5 py-3 text-center text-[14px] font-semibold text-white hover:opacity-90"
      >
        Go to your account
      </Link>
      <button
        type="button"
        onClick={() => void signOut()}
        className="text-[14px] font-medium text-brand-blue hover:underline"
      >
        Sign in with a different account
      </button>
    </main>
  );
}

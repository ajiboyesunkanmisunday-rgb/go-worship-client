'use client';

import Link from 'next/link';
import { UnavailableNotice } from '@/components/shared/unavailable-notice';
import { useSignOut } from '@/components/shared/use-sign-out';
import { isMemberOnly } from '@/lib/church-access';

type Props = {
  /** The portal that was opened. */
  portal: 'church' | 'platform';
  roles: string[];
};

/** Shown instead of an admin portal to an account that does not belong in it. */
export function WrongAccountNotice({ portal, roles }: Props) {
  // The member sign-in refuses platform accounts, so they are sent to their own.
  const signOut = useSignOut(portal === 'platform' ? '/system/login' : '/auth/login');
  const member = isMemberOnly(roles);

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-[460px] flex-col justify-center gap-4 p-6">
      <UnavailableNotice title={`This page is for ${portal} administrators`}>
        You are signed in with a {member ? 'member' : 'church'} account.
      </UnavailableNotice>
      <Link
        href={member ? '/dashboard' : '/ministry/dashboard'}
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

'use client';

import Link from 'next/link';
import { CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ChurchAccountHint } from '@/components/auth/church-account-hint';
import { useSiteContext } from '@/lib/site-context';

/** Confirms a password reset and sends the person to the sign-in that will accept their account. */
export function PasswordChanged() {
  const platform = useSiteContext().context?.contextType === 'SYSTEM_OWNER';
  return (
    <div role="status" className="flex w-full flex-col gap-5">
      <CheckCircle2 aria-hidden="true" className="size-12 text-[#22a45d]" />
      <div className="flex flex-col gap-2">
        <h1 className="text-page-title">Your password is changed</h1>
        <p className="text-page-subtitle">Sign in with your new password.</p>
      </div>
      <ChurchAccountHint action="Sign in" who="Church administrator, member or staff" />
      {platform ? (
        <Button asChild size="lg" variant="outline" className="w-full">
          <Link href="/system/login">Go Worship team sign in</Link>
        </Button>
      ) : (
        <div className="flex flex-col gap-3">
          <Button asChild size="lg" className="w-full">
            <Link href="/auth/login">Member or staff sign in</Link>
          </Button>
          <Button asChild size="lg" variant="outline" className="w-full">
            <Link href="/ministry/login">Church administrator sign in</Link>
          </Button>
        </div>
      )}
    </div>
  );
}

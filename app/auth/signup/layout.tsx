import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { SignupDraftCleanup } from '@/components/auth/signup-draft-cleanup';
import { fetchSiteContext } from '@/lib/api/bootstrap';
import { resolveUpstreamFromHeaders } from '@/lib/api/server';
import { createAccountHref } from '@/lib/header-links';

/** Member sign-up belongs to a church's own address; the platform's address registers a church. */
export default async function SignupLayout({ children }: { children: React.ReactNode }) {
  const context = await fetchSiteContext(await resolveUpstreamFromHeaders(await headers()));
  if (context?.contextType === 'SYSTEM_OWNER') redirect(createAccountHref(context));

  return <SignupDraftCleanup>{children}</SignupDraftCleanup>;
}

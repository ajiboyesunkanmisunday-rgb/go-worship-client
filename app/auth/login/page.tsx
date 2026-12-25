import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { SignInForm } from '@/components/auth/sign-in-form';
import { fetchSiteContext } from '@/lib/api/bootstrap';
import { resolveUpstreamFromHeaders } from '@/lib/api/server';
import { pathWithQuery } from '@/lib/login-redirect';

/**
 * The platform's address signs in the Go Worship team only. On a church's own
 * address this one page signs in its administrators, staff and members.
 */
export default async function LoginPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const context = await fetchSiteContext(await resolveUpstreamFromHeaders(await headers()));
  if (context?.contextType === 'SYSTEM_OWNER') {
    redirect(pathWithQuery('/system/login', await searchParams));
  }

  return <SignInForm redirectTo="/dashboard" signupHref="/auth/signup" portalKind="member" />;
}

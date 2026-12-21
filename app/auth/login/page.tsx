import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { SignInForm } from '@/components/auth/sign-in-form';
import { fetchSiteContext } from '@/lib/api/bootstrap';
import { resolveUpstreamFromHeaders } from '@/lib/api/server';

/** The platform's address signs in the Go Worship team only; churches sign in on their own address. */
export default async function LoginPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const context = await fetchSiteContext(await resolveUpstreamFromHeaders(await headers()));
  if (context?.contextType === 'SYSTEM_OWNER') {
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries(await searchParams)) {
      for (const item of [value ?? []].flat()) query.append(key, item);
    }
    redirect(`/system/login${query.size ? `?${query}` : ''}`);
  }

  return <SignInForm redirectTo="/dashboard" signupHref="/auth/signup" portalKind="member" />;
}

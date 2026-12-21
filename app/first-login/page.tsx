import { Suspense } from 'react';
import { headers } from 'next/headers';
import { fetchSiteContext } from '@/lib/api/bootstrap';
import { isSystemOwnerFrontendHost, resolveUpstreamFromHeaders } from '@/lib/api/server';
import { PublicNav } from '@/components/landing/public-nav';
import { FirstLoginContent } from './first-login-content';

export default async function FirstLoginPage() {
  const hdrs = await headers();
  const upstream = await resolveUpstreamFromHeaders(hdrs);
  const context = await fetchSiteContext(upstream);
  const host = hdrs.get('x-forwarded-host') ?? hdrs.get('host') ?? '';
  const loginPath = isSystemOwnerFrontendHost(host) ? '/system/login' : '/auth/login';

  return (
    <div className="min-h-screen bg-[#fafbff]">
      <PublicNav context={context} />
      <main className="flex min-h-screen items-center justify-center px-4 pb-12 pt-28">
        <Suspense fallback={null}>
          <FirstLoginContent loginPath={loginPath} />
        </Suspense>
      </main>
    </div>
  );
}

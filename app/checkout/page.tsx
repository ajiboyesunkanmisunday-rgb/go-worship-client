'use client';

import { UnavailableNotice } from '@/components/shared/unavailable-notice';
import { CheckoutShell } from '@/components/checkout/checkout-shell';
import { Button } from '@/components/ui/button';
import { LoadError } from '@/components/shared/load-error';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { getCheckoutConfig } from '@/lib/api/checkout';
import { ApiError } from '@/lib/api/client';

type ConfigState = { status: 'loading' | 'unavailable' | 'failed' } | { status: 'ready'; church?: string };

export default function CheckoutGivingPage() {
  const [config, setConfig] = useState<ConfigState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    getCheckoutConfig()
      .then((c) => setConfig({ status: 'ready', church: c.tenantDisplayName }))
      .catch((e: unknown) => {
        const refused = e instanceof ApiError && e.status >= 400 && e.status < 500;
        setConfig({ status: refused ? 'unavailable' : 'failed' });
      });
  }, [attempt]);

  const church = config.status === 'ready' ? config.church : undefined;

  return (
    <CheckoutShell>
      <div className="mx-auto flex w-full max-w-[493px] flex-col items-center gap-6 rounded-[28px] bg-white px-6 py-8 lg:px-10 lg:py-10">
        <Image
          src="/auth/infinity-blue.svg"
          alt="Go Worship"
          width={72}
          height={25}
          className="h-[25px] w-[72px]"
        />

        <div className="flex flex-col items-center gap-1 text-center">
          <h1 className="text-[26px] font-bold leading-[1.15] text-[#1a1a1a] lg:text-[30px]">
            {church && (
              <>
                {church}
                <br />
              </>
            )}
            Giving Platform
          </h1>
          <p className="max-w-[360px] text-[13px] text-[#5b5757]">
            A generous person will prosper; whoever refreshes others will be
            refreshed.
          </p>
        </div>

        {config.status === 'loading' && (
          <p role="status" className="text-[13px] text-[#5b5757]">Loading…</p>
        )}
        {config.status === 'failed' && (
          <LoadError
            message="The giving page could not be loaded."
            onRetry={() => {
              setConfig({ status: 'loading' });
              setAttempt((n) => n + 1);
            }}
          />
        )}
        {config.status === 'unavailable' && (
          <UnavailableNotice title="Online giving is not available here">
            Open the giving page on your church&apos;s own web address, or contact your church.
          </UnavailableNotice>
        )}
        {config.status === 'ready' && (
          <>
            <UnavailableNotice title="Giving without signing in is not available yet">
              Sign in to give from your member account, or contact your church for other ways to give.
            </UnavailableNotice>
            <Button asChild size="lg" className="h-[52px] w-full">
              <Link href="/auth/login?next=/dashboard/givings/give" className="no-underline">
                Sign in to give
              </Link>
            </Button>
          </>
        )}
      </div>
    </CheckoutShell>
  );
}

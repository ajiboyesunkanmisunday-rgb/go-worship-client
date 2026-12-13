'use client';

import { useEffect } from 'react';
import { getSystemBrandingAssets } from '@/lib/api/system';
import { getTenantBranding } from '@/lib/api/tenant';
import { SITE_CHANGED_EVENT } from '@/lib/api/site-changed';
import { uploadedImage } from '@/lib/api/site-photos';
import { useLoad } from '@/lib/api/use-load';
import { cn } from '@/lib/utils';

/** Loads branding again when an upload or a save changes it. */
function useBrand<T>(fetcher: () => Promise<T>) {
  const { data, reload } = useLoad(fetcher);
  useEffect(() => {
    window.addEventListener(SITE_CHANGED_EVENT, reload);
    return () => window.removeEventListener(SITE_CHANGED_EVENT, reload);
  }, [reload]);
  return data;
}

/** The church's logo and name in the header of its admin portals. */
export function ChurchIdentity({ nameClassName = 'text-[13px]' }: { nameClassName?: string }) {
  const brand = useBrand(getTenantBranding);
  const logo = uploadedImage(brand, ['LOGO_MARK', 'LOGO']);
  const name = brand?.organizationName ?? '';

  return (
    <div className="flex items-center gap-3">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={logo ?? '/Group 1000007662.svg'}
        alt={logo ? name : 'Go Worship'}
        className="size-[39px] object-contain"
      />
      <div className="hidden flex-col md:flex">
        <p className={cn('font-bold', nameClassName)}>{name}</p>
      </div>
    </div>
  );
}

/** The logo at the top of the platform's admin sidebar. */
export function PlatformLogo() {
  const assets = useBrand(getSystemBrandingAssets);
  const own = uploadedImage({ assets }, ['LOGO_DARK', 'LOGO_MARK']);

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={own ?? '/leadremit-logo-white.svg'}
      alt={own ? 'Platform logo' : 'Leadremit'}
      className="h-[26px] w-auto max-w-[160px] object-contain"
    />
  );
}

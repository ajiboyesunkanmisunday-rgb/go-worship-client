'use client';

import { cn } from '@/lib/utils';
import { CurrencyCircleDollarIcon } from '@/icons/currency';
import { NotificationsBell } from '@/components/shared/notifications-bell';
import { RoleSwitcher } from '@/components/shared/role-switcher';
import { SidebarMobile } from '@/components/shared/sidebar';
import { ProfileMenu } from '@/components/shared/profile-menu';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { getTenantBranding } from '@/lib/api/tenant';

function CompanyInfo() {
  const [name, setName] = useState('');
  const [location, setLocation] = useState('');

  useEffect(() => {
    getTenantBranding().then((b) => {
      if (b.organizationName) setName(b.organizationName);
    }).catch(() => {});
  }, []);

  return (
    <div className="flex flex-row items-center justify-start gap-3">
      <Image
        src="/Group 1000007662.svg"
        alt="Go Worship"
        width={40}
        height={40}
      />
      <div className="hidden flex-col items-start justify-start gap-1 md:flex">
        <p className="text-[14px] leading-[100%] font-bold tracking-[0%] md:text-[16px]">
          {name}
        </p>
        <span className="text-[13px] leading-[100%] tracking-[0%] text-brand-gray-500 md:text-[14px]">
          {location}
        </span>
      </div>
    </div>
  );
}

function HeaderActions() {
  return (
    <div className="flex items-center gap-3 lg:gap-5">
      <Link
        href="/dashboard/givings/give"
        className="flex h-10 items-center gap-1.5 rounded-[6px] bg-[#34a853] px-4 text-[14px] font-bold text-white no-underline transition-colors hover:bg-[#34a853]/90"
      >
        <CurrencyCircleDollarIcon color="#ffffff" className="size-5" />
        Give
      </Link>

      <NotificationsBell />

      <ProfileMenu />
    </div>
  );
}

export function Header() {
  return (
    <header
      className={cn(
        // z-30 keeps the header (and its role-switcher / notifications dropdowns)
        // above the fixed sidebar (z-20), while staying below dialogs (z-50).
        'fixed top-0 z-30 flex h-[80px] w-full items-center gap-2 border-b border-[#EDEDED]',
        'bg-white px-3 sm:gap-4 sm:px-6'
      )}
    >
      <SidebarMobile />
      <div className="hidden lg:block">
        <RoleSwitcher />
      </div>
      <div className="hidden h-8 w-px bg-[#EDEDED] lg:block" />
      <CompanyInfo />
      <div className="ml-auto">
        <HeaderActions />
      </div>
    </header>
  );
}

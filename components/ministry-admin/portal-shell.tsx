'use client';

import {
  CheckSquare,
  ClipboardList,
  Layers,
  LayoutGrid,
  NotepadText,
  UserCircle,
} from 'lucide-react';
import { NotificationsBell } from '@/components/shared/notifications-bell';
import { AdminProfileMenu } from '@/components/shared/admin-profile-menu';
import { CommunicationProvider } from '@/components/shared/communications-provider';
import { FloatingChatDock } from '@/components/shared/floating-chat-dock';
import Image from 'next/image';
import { RoleSwitcher } from '@/components/shared/role-switcher';
import { useState, useEffect } from 'react';
import { getTenantBranding } from '@/lib/api/tenant';
import { TopbarSearch } from '@/components/shared/topbar-search';
import { MobileNav, NavLinks } from './portal-nav';

const NAV_ITEMS = [
  { href: '/ministry-admin/dashboard', label: 'Dashboard', icon: LayoutGrid },
  { href: '/ministry-admin/events', label: 'Events List', icon: NotepadText },
  {
    href: '/ministry-admin/registrations',
    label: 'Registrations',
    icon: ClipboardList,
  },
  { href: '/ministry-admin/check-in', label: 'Check in', icon: CheckSquare },
  {
    href: '/ministry-admin/attendance',
    label: 'Attendance List',
    icon: Layers,
  },
  { href: '/ministry-admin/profile', label: 'Profile', icon: UserCircle },
];

function Sidebar() {
  return (
    <aside className="sticky top-4 hidden h-[calc(100vh-2rem)] w-[240px] shrink-0 flex-col gap-4 rounded-[10px] bg-[#f8fbff] p-4 lg:flex">
      {/* Role switcher */}
      <RoleSwitcher />
      <NavLinks items={NAV_ITEMS} />
    </aside>
  );
}

function Topbar() {
  const [orgName, setOrgName] = useState('');
  useEffect(() => {
    getTenantBranding().then((b) => { if (b.organizationName) setOrgName(b.organizationName); }).catch(() => {});
  }, []);
  return (
    <header className="flex h-[64px] items-center justify-between gap-4 rounded-[10px] bg-[#f8fbff] px-4">
      <div className="flex min-w-0 flex-1 items-center gap-2">
        <MobileNav items={NAV_ITEMS} />
        <TopbarSearch className="h-[46px] max-w-[270px] rounded-full bg-white" />
      </div>

      <div className="flex items-center gap-4">
        <NotificationsBell viewAllHref={null} />

        <div className="flex items-center gap-3">
          <Image
            src="/Group 1000007662.svg"
            alt="Go Worship"
            width={39}
            height={39}
          />
          <div className="hidden flex-col md:flex">
            <p className="text-[12px] font-bold">{orgName}</p>
          </div>
        </div>

        <AdminProfileMenu
          profileHref="/ministry-admin/profile"
        />
      </div>
    </header>
  );
}

export function PortalShell({ children }: { children: React.ReactNode }) {
  return (
    <CommunicationProvider>
      <div className="flex min-h-screen w-full gap-4 bg-white p-4">
        <Sidebar />
        <div className="flex min-w-0 flex-1 flex-col gap-4">
          <Topbar />
          <main className="flex-1 rounded-[10px] bg-[#f8fbff] p-4 pb-24 lg:p-6 lg:pb-24">
            {children}
          </main>
        </div>
        <FloatingChatDock />
      </div>
    </CommunicationProvider>
  );
}

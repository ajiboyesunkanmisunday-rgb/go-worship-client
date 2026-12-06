'use client';

import { cn } from '@/lib/utils';
import {
  ArrowLeftRight,
  Building2,
  UsersRound,
  ChartNoAxesColumn,
  CreditCard,
  ReceiptText,
  LayoutGrid,
  ScrollText,
  ShieldCheck,
  FileCode2,
  Paintbrush,
  Bell,
  Inbox,
  MessageCircle,
  Megaphone,
  Send,
  SendHorizontal,
  KeyRound,
  Layers,
  Fingerprint,
  Lock,
  Banknote,
  Menu,
  X,
} from 'lucide-react';
import { NotificationsBell } from '@/components/shared/notifications-bell';
import { TopbarSearch } from '@/components/shared/topbar-search';
import { AdminProfileMenu } from '@/components/shared/admin-profile-menu';
import { CommunicationProvider } from '@/components/shared/communications-provider';
import { FloatingChatDock } from '@/components/shared/floating-chat-dock';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';

type NavItem = { href: string; label: string; icon: React.ComponentType<{ className?: string }> };

const NAV_ITEMS: NavItem[] = [
  { href: '/system/dashboard', label: 'Overview', icon: LayoutGrid },
  { href: '/system/tenants', label: 'Merchants & tenants', icon: Building2 },
  { href: '/system/analytics', label: 'Analytics', icon: ChartNoAxesColumn },
  { href: '/system/transactions', label: 'Transactions', icon: ArrowLeftRight },
  { href: '/system/payment-gateways', label: 'Gateway governance', icon: CreditCard },
  { href: '/system/platform-users', label: 'System users', icon: UsersRound },
  { href: '/system/roles', label: 'System roles', icon: ShieldCheck },
  { href: '/system/permissions', label: 'System permissions', icon: KeyRound },
  { href: '/system/branding', label: 'Platform branding', icon: Paintbrush },
  { href: '/system/plans', label: 'Billing plans', icon: ReceiptText },
  { href: '/system/tenant-subscriptions', label: 'Tenant subscriptions', icon: Layers },
  { href: '/system/site-templates', label: 'Platform site templates', icon: FileCode2 },
  { href: '/system/audit-logs', label: 'Platform audit', icon: ScrollText },
  { href: '/system/mfa-security', label: 'MFA & security', icon: Fingerprint },
  { href: '/system/password-policy', label: 'Password policy', icon: Lock },
  { href: '/system/settlements', label: 'Settlements', icon: Banknote },
  { href: '/system/messages', label: 'Messages', icon: Inbox },
  { href: '/system/notifications', label: 'Notifications', icon: Bell },
  { href: '/system/live-chat', label: 'Live Chat', icon: MessageCircle },
  { href: '/system/announcements', label: 'Announcements', icon: Megaphone },
  { href: '/system/communication', label: 'Send notification', icon: Send },
  { href: '/system/communications-sent', label: 'Sent broadcasts', icon: SendHorizontal },
];

function NavContent({ pathname, onLinkClick }: { pathname: string; onLinkClick?: () => void }) {
  return (
    <nav className="flex flex-1 flex-col overflow-y-auto pb-4">
      {NAV_ITEMS.map((item) => {
        const isActive = pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onLinkClick}
            className={cn(
              'flex h-[40px] items-center gap-3 px-5 text-[12px] no-underline transition-colors',
              isActive
                ? 'bg-white/15 font-medium text-white'
                : 'text-white/60 hover:bg-white/8 hover:text-white/90'
            )}
          >
            <item.icon className="size-[15px] shrink-0" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="sticky top-0 hidden h-screen w-[220px] shrink-0 flex-col bg-[#152242] lg:flex">
      <div className="flex items-center gap-2 px-5 py-5">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/leadremit-logo-white.svg" alt="Leadremit" className="h-[26px] w-auto" />
      </div>
      <NavContent pathname={pathname} />
    </aside>
  );
}

function Topbar({ onMenuClick }: { onMenuClick: () => void }) {
  return (
    <header className="flex h-[60px] items-center justify-between gap-4 bg-[#152242] px-4 lg:px-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          aria-label="Open navigation menu"
          className="flex size-9 items-center justify-center rounded-[8px] text-white/80 hover:bg-white/10 lg:hidden"
        >
          <Menu className="size-5" />
        </button>
        <TopbarSearch tone="dark" />
      </div>

      <div className="flex items-center gap-4">
        <NotificationsBell tone="dark" />
        <AdminProfileMenu
          profileHref="/system/settings"
          settingsHref="/system/settings"
          tone="dark"
        />
      </div>
    </header>
  );
}

function MobileDrawer({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const pathname = usePathname();

  if (!open) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-40 bg-black/50 lg:hidden"
        onClick={onClose}
        aria-hidden="true"
      />
      {/* Drawer */}
      <div className="fixed inset-y-0 left-0 z-50 flex w-[260px] flex-col bg-[#152242] lg:hidden">
        <div className="flex items-center justify-between px-5 py-5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/leadremit-logo-white.svg" alt="Leadremit" className="h-[26px] w-auto" />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="flex size-8 items-center justify-center rounded-full text-white/70 hover:bg-white/10"
          >
            <X className="size-4" />
          </button>
        </div>
        <NavContent pathname={pathname} onLinkClick={onClose} />
      </div>
    </>
  );
}

export function PortalShell({ children }: { children: React.ReactNode }) {
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <CommunicationProvider>
      <div className="flex min-h-screen w-full bg-[#152242]">
        <Sidebar />
        <MobileDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} />
        <div className="flex min-w-0 flex-1 flex-col">
          <Topbar onMenuClick={() => setDrawerOpen(true)} />
          <main className="flex-1 rounded-tl-[16px] bg-[#f6f8fc] p-4 lg:p-6">
            {children}
          </main>
        </div>
        <FloatingChatDock />
      </div>
    </CommunicationProvider>
  );
}

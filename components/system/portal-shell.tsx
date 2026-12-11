'use client';

import { cn } from '@/lib/utils';
import { NoAccessNotice } from '@/components/shared/no-access-notice';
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
  History,
  Layers,
  Fingerprint,
  Lock,
  Banknote,
  Globe,
  Library,
  FileText,
  Settings,
  LifeBuoy,
  Plus,
  Minus,
  Menu,
  X,
} from 'lucide-react';
import { NotificationsBell } from '@/components/shared/notifications-bell';
import { TopbarSearch } from '@/components/shared/topbar-search';
import { AdminProfileMenu } from '@/components/shared/admin-profile-menu';
import { CommunicationProvider } from '@/components/shared/communications-provider';
import { FloatingChatDock } from '@/components/shared/floating-chat-dock';
import { WrongAccountNotice } from '@/components/shared/wrong-account-notice';
import { getSessionRoles } from '@/lib/api/auth';
import { isChurchOrMemberOnly } from '@/lib/church-access';
import { currentHref } from '@/lib/current-page';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, useEffect } from 'react';

type NavItem = { href: string; label: string; icon: React.ComponentType<{ className?: string }> };
type NavGroup = { label: string; items: NavItem[] };

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'WORKSPACE',
    items: [
      { href: '/system/dashboard', label: 'Overview', icon: LayoutGrid },
      { href: '/system/tenants', label: 'Merchants & tenants', icon: Building2 },
      { href: '/system/analytics', label: 'Analytics', icon: ChartNoAxesColumn },
    ],
  },
  {
    label: 'PAYMENTS & BILLING',
    items: [
      { href: '/system/transactions', label: 'Transactions', icon: ArrowLeftRight },
      { href: '/system/payment-gateways', label: 'Gateway governance', icon: CreditCard },
      { href: '/system/plans', label: 'Billing plans', icon: ReceiptText },
      { href: '/system/tenant-subscriptions', label: 'Tenant subscriptions', icon: Layers },
      { href: '/system/subscription-history', label: 'Subscription history', icon: History },
      { href: '/system/settlements', label: 'Settlements', icon: Banknote },
    ],
  },
  {
    label: 'WEBSITE & DESIGN',
    items: [
      { href: '/system/branding', label: 'Platform branding', icon: Paintbrush },
      { href: '/system/template-library', label: 'Template library', icon: Library },
      { href: '/system/site-templates', label: 'Installed templates', icon: FileCode2 },
      { href: '/system/site-pages', label: 'Website information', icon: FileText },
    ],
  },
  {
    label: 'COMMUNICATIONS',
    items: [
      { href: '/system/enquiries', label: 'Website enquiries', icon: Globe },
      { href: '/system/messages', label: 'Messages', icon: Inbox },
      { href: '/system/notifications', label: 'Notifications', icon: Bell },
      { href: '/system/live-chat', label: 'Live Chat', icon: MessageCircle },
      { href: '/system/announcements', label: 'Announcements', icon: Megaphone },
      { href: '/system/communication', label: 'Send notification', icon: Send },
      { href: '/system/communications-sent', label: 'Sent broadcasts', icon: SendHorizontal },
      { href: '/system/support', label: 'Support management', icon: LifeBuoy },
    ],
  },
  {
    label: 'ADMINISTRATION & SECURITY',
    items: [
      { href: '/system/platform-users', label: 'System users', icon: UsersRound },
      { href: '/system/roles', label: 'System roles', icon: ShieldCheck },
      { href: '/system/permissions', label: 'System permissions', icon: KeyRound },
      { href: '/system/audit-logs', label: 'Platform audit', icon: ScrollText },
      { href: '/system/mfa-security', label: 'MFA & security', icon: Fingerprint },
      { href: '/system/password-policy', label: 'Password policy', icon: Lock },
      { href: '/system/settings', label: 'Settings', icon: Settings },
    ],
  },
];

function NavContent({
  pathname,
  openGroups,
  toggle,
  onLinkClick,
}: {
  pathname: string;
  openGroups: Record<string, boolean>;
  toggle: (label: string) => void;
  onLinkClick?: () => void;
}) {
  const selected = selectedHref(pathname);

  return (
    <nav className="flex flex-1 flex-col overflow-y-auto pb-4">
      {NAV_GROUPS.map((group) => {
        const isOpen = openGroups[group.label] ?? true;
        return (
          <div key={group.label}>
            <button
              type="button"
              onClick={() => toggle(group.label)}
              className="flex w-full items-center justify-between px-5 py-2 text-[10px] font-semibold tracking-wider text-white/40 hover:text-white/60"
            >
              {group.label}
              {isOpen ? (
                <Minus className="size-[11px] shrink-0" />
              ) : (
                <Plus className="size-[11px] shrink-0" />
              )}
            </button>
            {isOpen &&
              group.items.map((item) => {
                const isActive = item.href === selected;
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
          </div>
        );
      })}
    </nav>
  );
}

function selectedHref(pathname: string) {
  return currentHref(pathname, NAV_GROUPS.flatMap((g) => g.items.map((item) => item.href)));
}

function groupForPath(pathname: string): string {
  const selected = selectedHref(pathname);
  return NAV_GROUPS.find((g) => g.items.some((item) => item.href === selected))?.label ?? NAV_GROUPS[0].label;
}

function oneOpen(active: string): Record<string, boolean> {
  return Object.fromEntries(NAV_GROUPS.map((g) => [g.label, g.label === active]));
}

function Sidebar() {
  const pathname = usePathname();
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(() =>
    oneOpen(groupForPath(pathname))
  );

  useEffect(() => {
    setOpenGroups(oneOpen(groupForPath(pathname)));
  }, [pathname]);

  const toggle = (label: string) =>
    setOpenGroups((prev) => {
      const isOpening = !prev[label];
      if (isOpening) {
        return oneOpen(label);
      }
      return { ...prev, [label]: false };
    });

  return (
    <aside className="sticky top-0 hidden h-screen w-[220px] shrink-0 flex-col bg-brand-navy lg:flex">
      <div className="flex items-center gap-2 px-5 py-5">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/leadremit-logo-white.svg" alt="Leadremit" className="h-[26px] w-auto" />
      </div>
      <NavContent pathname={pathname} openGroups={openGroups} toggle={toggle} />
    </aside>
  );
}

function Topbar({ onMenuClick }: { onMenuClick: () => void }) {
  return (
    <header className="flex h-[60px] items-center justify-between gap-4 bg-brand-navy px-4 lg:px-6">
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
        <NotificationsBell tone="dark" viewAllHref="/system/notifications" />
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
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(() =>
    oneOpen(groupForPath(pathname))
  );

  useEffect(() => {
    setOpenGroups(oneOpen(groupForPath(pathname)));
  }, [pathname]);

  const toggle = (label: string) =>
    setOpenGroups((prev) => {
      const isOpening = !prev[label];
      if (isOpening) {
        return oneOpen(label);
      }
      return { ...prev, [label]: false };
    });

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
      <div className="fixed inset-y-0 left-0 z-50 flex w-[260px] flex-col bg-brand-navy lg:hidden">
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
        <NavContent
          pathname={pathname}
          openGroups={openGroups}
          toggle={toggle}
          onLinkClick={onClose}
        />
      </div>
    </>
  );
}

export function PortalShell({ children }: { children: React.ReactNode }) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [roles, setRoles] = useState<string[]>([]);

  useEffect(() => {
    // Without the roles the portal is shown; the API still decides what each page may load.
    getSessionRoles().then(setRoles).catch(() => {});
  }, []);

  if (isChurchOrMemberOnly(roles)) return <WrongAccountNotice portal="platform" roles={roles} />;

  return (
    <CommunicationProvider>
      <div className="flex min-h-screen w-full bg-brand-navy">
        <Sidebar />
        <MobileDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} />
        <div className="flex min-w-0 flex-1 flex-col">
          <Topbar onMenuClick={() => setDrawerOpen(true)} />
          <main className="flex-1 rounded-tl-[16px] bg-[#f6f8fc] p-4 pb-24 lg:p-6 lg:pb-24">
            <NoAccessNotice />
            {children}
          </main>
        </div>
        <FloatingChatDock />
      </div>
    </CommunicationProvider>
  );
}

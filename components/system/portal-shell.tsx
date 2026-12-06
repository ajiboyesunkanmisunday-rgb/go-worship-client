'use client';

import { cn } from '@/lib/utils';
import {
  ArrowLeftRight,
  Building2,
  UsersRound,
  ChartNoAxesColumn,
  CreditCard,
  MessageSquare,
  ReceiptText,
  LayoutGrid,
  ScrollText,
  Settings,
  ShieldCheck,
  FileCode2,
  FileText,
  Paintbrush,
  Library,
  Plus,
  Minus,
  Bell,
  Inbox,
  MessageCircle,
  Globe,
  Megaphone,
  Send,
  SendHorizontal,
  KeyRound,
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
type NavGroup = { number: string; label: string; items: NavItem[] };

const NAV_GROUPS: NavGroup[] = [
  {
    number: '01',
    label: 'WORKSPACE',
    items: [
      { href: '/system/dashboard', label: 'Dashboard', icon: LayoutGrid },
      { href: '/system/tenants', label: 'Tenants Management', icon: Building2 },
      { href: '/system/analytics', label: 'Analytics', icon: ChartNoAxesColumn },
    ],
  },
  {
    number: '02',
    label: 'PAYMENTS & BILLING',
    items: [
      { href: '/system/transactions', label: 'Transactions', icon: ArrowLeftRight },
      { href: '/system/plans', label: 'Plans & Billing', icon: ReceiptText },
      { href: '/system/payment-gateways', label: 'Payment Gateways', icon: CreditCard },
    ],
  },
  {
    number: '03',
    label: 'WEBSITE & DESIGN',
    items: [
      { href: '/system/branding', label: 'Platform Branding', icon: Paintbrush },
      { href: '/system/template-library', label: 'Template library', icon: Library },
      { href: '/system/site-templates', label: 'Installed templates', icon: FileCode2 },
      { href: '/system/site-pages', label: 'Website Information', icon: FileText },
    ],
  },
  {
    number: '04',
    label: 'COMMUNICATIONS',
    items: [
      { href: '/system/enquiries', label: 'Website enquiries', icon: Globe },
      { href: '/system/messages', label: 'Messages', icon: Inbox },
      { href: '/system/notifications', label: 'Notifications', icon: Bell },
      { href: '/system/live-chat', label: 'Live Chat', icon: MessageCircle },
      { href: '/system/announcements', label: 'Announcements', icon: Megaphone },
      { href: '/system/communication', label: 'Send notification', icon: Send },
      { href: '/system/communications-sent', label: 'Sent broadcasts', icon: SendHorizontal },
    ],
  },
  {
    number: '05',
    label: 'ADMINISTRATION & SECURITY',
    items: [
      { href: '/system/platform-users', label: 'Platform Users', icon: UsersRound },
      { href: '/system/roles', label: 'Roles & Permissions', icon: ShieldCheck },
      { href: '/system/permissions', label: 'System Permissions', icon: KeyRound },
      { href: '/system/audit-logs', label: 'Audit Logs', icon: ScrollText },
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
  openGroups: Record<number, boolean>;
  toggle: (idx: number) => void;
  onLinkClick?: () => void;
}) {
  return (
    <nav className="flex flex-1 flex-col overflow-y-auto pb-4">
      {NAV_GROUPS.map((group, idx) => {
        const isOpen = !!openGroups[idx];
        const hasActive = group.items.some((item) => pathname.startsWith(item.href));
        return (
          <div key={group.number}>
            <button
              type="button"
              onClick={() => toggle(idx)}
              className={cn(
                'flex w-full items-center justify-between px-5 py-3 text-left transition-colors',
                hasActive ? 'text-white' : 'text-white/50 hover:text-white/80'
              )}
            >
              <span className="text-[11px] font-semibold tracking-wide">
                {group.number} {group.label}
              </span>
              {isOpen
                ? <Minus className="size-[14px] shrink-0" />
                : <Plus className="size-[14px] shrink-0" />
              }
            </button>

            {isOpen && (
              <div className="flex flex-col pb-1">
                {group.items.map((item) => {
                  const isActive = pathname.startsWith(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={onLinkClick}
                      className={cn(
                        'flex h-[40px] items-center gap-3 pl-8 pr-4 text-[12px] no-underline transition-colors',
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
            )}
          </div>
        );
      })}
    </nav>
  );
}

function Sidebar() {
  const pathname = usePathname();
  const activeGroupIndex = NAV_GROUPS.findIndex((g) =>
    g.items.some((item) => pathname.startsWith(item.href))
  );
  const [openGroups, setOpenGroups] = useState<Record<number, boolean>>(
    activeGroupIndex >= 0 ? { [activeGroupIndex]: true } : { 0: true }
  );
  const toggle = (idx: number) =>
    setOpenGroups((prev) => ({ [idx]: !prev[idx] }));

  return (
    <aside className="sticky top-0 hidden h-screen w-[220px] shrink-0 flex-col bg-[#152242] lg:flex">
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
  const activeGroupIndex = NAV_GROUPS.findIndex((g) =>
    g.items.some((item) => pathname.startsWith(item.href))
  );
  const [openGroups, setOpenGroups] = useState<Record<number, boolean>>(
    activeGroupIndex >= 0 ? { [activeGroupIndex]: true } : { 0: true }
  );
  const toggle = (idx: number) =>
    setOpenGroups((prev) => ({ [idx]: !prev[idx] }));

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
        <NavContent pathname={pathname} openGroups={openGroups} toggle={toggle} onLinkClick={onClose} />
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

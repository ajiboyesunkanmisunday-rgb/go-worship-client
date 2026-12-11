'use client';

import { cn } from '@/lib/utils';
import {
  Banknote,
  BarChart3,
  Bell,
  CalendarDays,
  DollarSign,
  FileCode2,
  FileText,
  FolderOpen,
  Globe,
  HandCoins,
  HeartHandshake,
  History,
  Inbox,
  LayoutGrid,
  Library,
  Link2,
  Lock,
  Mail,
  Megaphone,
  Menu,
  MessageCircle,
  Minus,
  Paintbrush,
  Plus,
  Send,
  SendHorizontal,
  Settings,
  ShieldCheck,
  Users,
  UserRound,
  X,
  Zap,
} from 'lucide-react';
import { NotificationsBell } from '@/components/shared/notifications-bell';
import { TopbarSearch } from '@/components/shared/topbar-search';
import { NeedHelpPill } from '@/components/shared/need-help';
import { AdminProfileMenu } from '@/components/shared/admin-profile-menu';
import { CommunicationProvider } from '@/components/shared/communications-provider';
import { FloatingChatDock } from '@/components/shared/floating-chat-dock';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { RoleSwitcher } from '@/components/shared/role-switcher';
import { useState, useEffect } from 'react';
import { getTenantBranding } from '@/lib/api/tenant';
import { getSessionRoles } from '@/lib/api/auth';
import { isChurchStaff, isMemberOnly, staffMayOpen, staffPages } from '@/lib/church-access';
import { currentHref } from '@/lib/current-page';
import { UnavailableNotice } from '@/components/shared/unavailable-notice';
import { STAFF_ITEMS } from '@/components/ministry/staff-nav';
import { WrongAccountNotice } from '@/components/shared/wrong-account-notice';

type NavItem = { href: string; label: string; icon: React.ComponentType<{ className?: string }> };
type NavGroup = { number: string; label: string; items: NavItem[] };

const NAV_GROUPS: NavGroup[] = [
  {
    number: '01',
    label: 'WORKSPACE',
    items: [
      { href: '/ministry/dashboard', label: 'Overview', icon: LayoutGrid },
      { href: '/ministry/analytics', label: 'Analytics', icon: BarChart3 },
    ],
  },
  {
    number: '02',
    label: 'COMMUNITY & SERVICES',
    items: [
      { href: '/ministry/groups', label: 'Groups', icon: Users },
      { href: '/ministry/members', label: 'Members', icon: UserRound },
      { href: '/ministry/events', label: 'Events', icon: CalendarDays },
      { href: '/ministry/visitor-follow-ups', label: 'Follow-ups', icon: HeartHandshake },
      { href: '/ministry/media', label: 'Media', icon: FolderOpen },
    ],
  },
  {
    number: '03',
    label: 'PAYMENTS & BILLING',
    items: [
      { href: '/ministry/finance', label: 'Finance', icon: DollarSign },
      { href: '/ministry/donations', label: 'Donations', icon: HandCoins },
      { href: '/ministry/checkout-links', label: 'Checkout links', icon: Link2 },
      { href: '/ministry/settlements', label: 'Settlements', icon: Banknote },
      { href: '/ministry/subscription-history', label: 'Subscription history', icon: History },
    ],
  },
  {
    number: '04',
    label: 'WEBSITE & DESIGN',
    items: [
      { href: '/ministry/custom-domain', label: 'Custom domain', icon: Globe },
      { href: '/ministry/branding', label: 'Branding', icon: Paintbrush },
      { href: '/ministry/template-library', label: 'Template library', icon: Library },
      { href: '/ministry/site-templates', label: 'Installed templates', icon: FileCode2 },
      { href: '/ministry/site-pages', label: 'Website information', icon: FileText },
    ],
  },
  {
    number: '05',
    label: 'COMMUNICATIONS',
    items: [
      { href: '/ministry/website-enquiries', label: 'Website enquiries', icon: Mail },
      { href: '/ministry/messages', label: 'Messages', icon: Inbox },
      { href: '/ministry/notifications', label: 'Notifications', icon: Bell },
      { href: '/ministry/live-chat', label: 'Live Chat', icon: MessageCircle },
      { href: '/ministry/chat-profiles', label: 'Chat profiles', icon: UserRound },
      { href: '/ministry/announcements', label: 'Announcements', icon: Megaphone },
      { href: '/ministry/communication', label: 'Send notification', icon: Send },
      { href: '/ministry/communications-sent', label: 'Sent broadcasts', icon: SendHorizontal },
      { href: '/ministry/notification-campaigns', label: 'Notification campaigns', icon: Zap },
    ],
  },
  {
    number: '06',
    label: 'ADMINISTRATION & SECURITY',
    items: [
      { href: '/ministry/users', label: 'Users', icon: Users },
      { href: '/ministry/roles', label: 'Roles', icon: ShieldCheck },
      { href: '/ministry/permissions', label: 'Permissions', icon: Lock },
      { href: '/ministry/security/mfa', label: 'MFA & security', icon: ShieldCheck },
      { href: '/ministry/password-policy', label: 'Password policy', icon: Lock },
      { href: '/ministry/settings', label: 'Settings', icon: Settings },
    ],
  },
];

/** The menu for these roles; empty until the roles are known. */
function navGroups(roles: string[] | null): NavGroup[] {
  if (!roles) return [];
  if (!isChurchStaff(roles)) return NAV_GROUPS;
  const allowed = staffPages(roles);
  return [{ number: '01', label: 'STAFF', items: STAFF_ITEMS.filter((item) => allowed.includes(item.href)) }];
}

function selectedHref(groups: NavGroup[], pathname: string) {
  return currentHref(pathname, groups.flatMap((g) => g.items.map((item) => item.href)));
}

/** One menu section is open at a time, starting with the current page's. */
function useOpenSection(groups: NavGroup[], pathname: string) {
  const selected = selectedHref(groups, pathname);
  const current = groups.findIndex((g) => g.items.some((item) => item.href === selected));
  const [openSection, setOpenSection] = useState<number | null>(Math.max(current, 0));
  const toggle = (idx: number) => setOpenSection((open) => (open === idx ? null : idx));
  return { openSection, toggle };
}

function NavContent({
  groups,
  pathname,
  openSection,
  toggle,
  onLinkClick,
}: {
  groups: NavGroup[];
  pathname: string;
  openSection: number | null;
  toggle: (idx: number) => void;
  onLinkClick?: () => void;
}) {
  const selected = selectedHref(groups, pathname);

  return (
    <nav className="flex flex-1 flex-col overflow-y-auto pb-4">
      {groups.map((group, idx) => {
        const isOpen = openSection === idx;
        const hasActive = group.items.some((item) => item.href === selected);
        return (
          <div key={group.number}>
            <button
              type="button"
              onClick={() => toggle(idx)}
              aria-expanded={isOpen}
              className={cn(
                'flex w-full items-center justify-between px-4 py-2.5 text-left transition-colors',
                hasActive ? 'text-[#333]' : 'text-[#999] hover:text-[#555]'
              )}
            >
              <span className="text-[10px] font-semibold tracking-wider uppercase">
                {group.number} {group.label}
              </span>
              {isOpen
                ? <Minus className="size-[12px] shrink-0" />
                : <Plus className="size-[12px] shrink-0" />
              }
            </button>

            {isOpen && (
              <div className="flex flex-col pb-1">
                {group.items.map((item) => {
                  const isActive = item.href === selected;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={onLinkClick}
                      aria-current={isActive ? 'page' : undefined}
                      className={cn(
                        'flex h-[38px] items-center gap-2.5 pl-7 pr-4 text-[12px] no-underline transition-colors',
                        isActive
                          ? 'bg-brand-blue/10 font-medium text-brand-blue'
                          : 'text-[#555] hover:bg-[#f5f5f5] hover:text-[#333]'
                      )}
                    >
                      <item.icon className="size-[14px] shrink-0" />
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

function Sidebar({ groups }: { groups: NavGroup[] }) {
  const pathname = usePathname();
  const { openSection, toggle } = useOpenSection(groups, pathname);

  return (
    <aside className="sticky top-0 hidden h-screen w-[220px] shrink-0 flex-col border-r border-[#ededed] bg-white lg:flex">
      <div className="px-4 py-4">
        <RoleSwitcher />
      </div>
      <NavContent groups={groups} pathname={pathname} openSection={openSection} toggle={toggle} />
      <div className="border-t border-[#ededed] p-4">
        <NeedHelpPill />
      </div>
    </aside>
  );
}

function MobileDrawer({ groups, open, onClose }: { groups: NavGroup[]; open: boolean; onClose: () => void }) {
  const pathname = usePathname();
  const { openSection, toggle } = useOpenSection(groups, pathname);

  if (!open) return null;

  return (
    <>
      <div
        className="fixed inset-0 z-40 bg-black/40 lg:hidden"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="fixed inset-y-0 left-0 z-50 flex w-[260px] flex-col border-r border-[#ededed] bg-white lg:hidden">
        <div className="flex items-center justify-between px-4 py-4">
          <RoleSwitcher />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="flex size-8 items-center justify-center rounded-full text-[#555] hover:bg-[#f5f5f5]"
          >
            <X className="size-4" />
          </button>
        </div>
        <NavContent groups={groups} pathname={pathname} openSection={openSection} toggle={toggle} onLinkClick={onClose} />
        <div className="border-t border-[#ededed] p-4">
          <NeedHelpPill />
        </div>
      </div>
    </>
  );
}

function Topbar({ staff, onMenuClick }: { staff: boolean; onMenuClick: () => void }) {
  const [orgName, setOrgName] = useState('');

  useEffect(() => {
    getTenantBranding()
      .then((b) => {
        if (b.organizationName) setOrgName(b.organizationName);
      })
      .catch(() => {});
  }, []);

  return (
    <header className="flex h-[64px] items-center justify-between gap-4 border-b border-[#ededed] bg-white px-4 lg:px-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          aria-label="Open navigation menu"
          className="flex size-9 items-center justify-center rounded-[8px] text-[#555] hover:bg-[#f5f5f5] lg:hidden"
        >
          <Menu className="size-5" />
        </button>
        <TopbarSearch />
      </div>

      <div className="flex items-center gap-5">
        <NotificationsBell viewAllHref="/ministry/notifications" />

        <div className="flex items-center gap-3">
          <Image
            src="/Group 1000007662.svg"
            alt="Go Worship"
            width={39}
            height={39}
          />
          <div className="hidden flex-col md:flex">
            <p className="text-[13px] font-bold">{orgName}</p>
          </div>
        </div>

        <AdminProfileMenu
          profileHref={staff ? '/ministry/my-account' : '/ministry/settings'}
          settingsHref={staff ? undefined : '/ministry/settings'}
        />
      </div>
    </header>
  );
}

export function PortalShell({ children }: { children: React.ReactNode }) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const pathname = usePathname();
  const [roles, setRoles] = useState<string[] | null>(null);

  useEffect(() => {
    getSessionRoles()
      .then(setRoles)
      // Without the roles the full menu is shown; the API still decides what each page may load.
      .catch(() => setRoles([]));
  }, []);

  const groups = navGroups(roles);
  const staff = roles !== null && isChurchStaff(roles);
  const refused = staff && !staffMayOpen(roles, pathname);
  // The menus pick which group starts open when they mount, so they remount once the roles arrive.
  const menuKey = roles ? 'ready' : 'loading';

  if (roles && isMemberOnly(roles)) return <WrongAccountNotice portal="church" roles={roles} />;

  return (
    <CommunicationProvider>
      <div className="flex min-h-screen w-full bg-white">
        <Sidebar key={`side-${menuKey}`} groups={groups} />
        <MobileDrawer key={`drawer-${menuKey}`} groups={groups} open={drawerOpen} onClose={() => setDrawerOpen(false)} />
        <div className="flex min-w-0 flex-1 flex-col">
          <Topbar staff={staff} onMenuClick={() => setDrawerOpen(true)} />
          <main className="flex-1 bg-[#fbfcff] p-4 pb-24 lg:p-6 lg:pb-24">
            {refused ? (
              <UnavailableNotice title="This page is for church administrators">
                Your staff account does not include it.{' '}
                <Link href="/ministry/dashboard" className="font-medium underline">Go to your overview</Link>
              </UnavailableNotice>
            ) : (
              children
            )}
          </main>
        </div>
        <FloatingChatDock />
      </div>
    </CommunicationProvider>
  );
}

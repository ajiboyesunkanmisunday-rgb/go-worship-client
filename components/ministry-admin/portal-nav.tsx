'use client';

import { Menu, type LucideIcon } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { RoleSwitcher } from '@/components/shared/role-switcher';
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { currentHref } from '@/lib/current-page';
import { cn } from '@/lib/utils';

export type NavItem = { href: string; label: string; icon: LucideIcon };

export function NavLinks({ items, onNavigate }: { items: NavItem[]; onNavigate?: () => void }) {
  const pathname = usePathname();
  const selected = currentHref(pathname, items.map((item) => item.href));

  return (
    <nav className="flex flex-1 flex-col gap-1">
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          onClick={onNavigate}
          aria-current={item.href === selected ? 'page' : undefined}
          className={cn(
            'flex h-[44px] shrink-0 items-center gap-3 rounded-[6px] px-3 text-[13px] no-underline transition-colors',
            item.href === selected
              ? 'bg-brand-blue font-medium text-white'
              : 'text-[#343434] hover:bg-brand-blue/5'
          )}
        >
          <item.icon className="size-[18px] shrink-0" />
          {item.label}
        </Link>
      ))}
    </nav>
  );
}

/** Menu button and slide-in navigation for screens too narrow for the sidebar. */
export function MobileNav({ items }: { items: NavItem[] }) {
  const [open, setOpen] = useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        aria-label="Open menu"
        className="flex size-9 shrink-0 items-center justify-center rounded-[8px] text-[#555] hover:bg-[#f5f5f5] lg:hidden"
      >
        <Menu className="size-5" />
      </SheetTrigger>
      <SheetContent side="left" aria-describedby={undefined} className="w-[260px] overflow-y-auto bg-white p-4 pt-14">
        <SheetTitle className="sr-only">Menu</SheetTitle>
        <RoleSwitcher />
        <NavLinks items={items} onNavigate={() => setOpen(false)} />
      </SheetContent>
    </Sheet>
  );
}

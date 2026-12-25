'use client';

import Link from 'next/link';
import { Menu } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import type { MenuEntry } from '@/lib/header-links';

/** A public header's links on screens too narrow to show them in a row. */
export function PhoneMenu({ links, className }: { links: MenuEntry[]; className?: string }) {
  if (links.length === 0) return null;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="Open menu"
        className={cn('flex size-10 shrink-0 items-center justify-center rounded-full xl:hidden', className)}
      >
        <Menu className="size-6" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        {links.map((link) =>
          link.children ? (
            <div key={link.href}>
              <DropdownMenuSeparator />
              <DropdownMenuLabel className="text-[13px] font-semibold uppercase tracking-wide text-muted-foreground">
                {link.label}
              </DropdownMenuLabel>
              {link.children.map((page) => (
                <DropdownMenuItem key={page.href} asChild>
                  <Link href={page.href} className="py-3 pl-4 text-[15px]">
                    {page.label}
                  </Link>
                </DropdownMenuItem>
              ))}
              <DropdownMenuSeparator />
            </div>
          ) : (
            <DropdownMenuItem key={`${link.href} ${link.label}`} asChild>
              <Link href={link.href} className="py-3 text-[15px]">
                {link.label}
              </Link>
            </DropdownMenuItem>
          )
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

'use client';

import Link from 'next/link';
import { Menu } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';

/** A public header's links on screens too narrow to show them in a row. */
export function PhoneMenu({ links, className }: { links: { href: string; label: string }[]; className?: string }) {
  if (links.length === 0) return null;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="Open menu"
        className={cn('flex size-10 shrink-0 items-center justify-center rounded-full sm:hidden', className)}
      >
        <Menu className="size-6" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        {links.map((link) => (
          <DropdownMenuItem key={`${link.href} ${link.label}`} asChild>
            <Link href={link.href} className="py-3 text-[15px]">
              {link.label}
            </Link>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

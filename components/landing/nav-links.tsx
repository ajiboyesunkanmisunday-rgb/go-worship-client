'use client';

import Link from 'next/link';
import { ChevronDown } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import type { MenuEntry } from '@/lib/header-links';

/** A landing page header's menu, light over the hero and dark once the page scrolls. */
export function NavLinks({ links, scrolled }: { links: MenuEntry[]; scrolled: boolean }) {
  const style = cn(
    'hidden items-center gap-1 whitespace-nowrap text-[14px] font-medium transition-colors xl:flex',
    scrolled ? 'text-[#333] hover:text-[#111]' : 'text-white/80 hover:text-white'
  );

  return (
    <>
      {links.map((link) =>
        link.children ? (
          <DropdownMenu key={link.href}>
            <DropdownMenuTrigger className={cn(style, 'cursor-pointer outline-none focus-visible:underline')}>
              {link.label}
              <ChevronDown className="size-4" aria-hidden="true" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="min-w-48">
              {link.children.map((page) => (
                <DropdownMenuItem key={page.href} asChild>
                  <Link href={page.href} className="py-2.5 text-[14px]">
                    {page.label}
                  </Link>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        ) : (
          <Link key={link.href} href={link.href} className={style}>
            {link.label}
          </Link>
        )
      )}
    </>
  );
}

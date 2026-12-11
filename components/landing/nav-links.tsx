import Link from 'next/link';
import { cn } from '@/lib/utils';

/** A landing page header's menu, light over the hero and dark once the page scrolls. */
export function NavLinks({ links, scrolled }: { links: { href: string; label: string }[]; scrolled: boolean }) {
  return (
    <>
      {links.map((link) => (
        <Link
          key={link.href}
          href={link.href}
          className={cn(
            'hidden whitespace-nowrap text-[14px] font-medium transition-colors xl:block',
            scrolled ? 'text-[#333] hover:text-[#111]' : 'text-white/80 hover:text-white'
          )}
        >
          {link.label}
        </Link>
      ))}
    </>
  );
}

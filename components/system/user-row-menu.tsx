'use client';

import { MoreHorizontal } from 'lucide-react';
import { useRouter } from 'next/navigation';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

/** Row "⋯" menu on Platform Users. It opens over the table so no row or scroll area cuts it off. */
export function UserRowMenu({ userId }: { userId: string }) {
  const router = useRouter();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="Row actions"
          className="icon-stack min-h-7 min-w-7 rounded-[6px] px-1 text-brand-gray-500 transition-colors hover:bg-[#f2f2f2]"
        >
          <MoreHorizontal className="size-4" />
          <span className="icon-label">Actions</span>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-[160px]">
        <DropdownMenuItem
          className="text-[12px]"
          onSelect={() => router.push(`/system/platform-users?user=${encodeURIComponent(userId)}`, { scroll: false })}
        >
          View details
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

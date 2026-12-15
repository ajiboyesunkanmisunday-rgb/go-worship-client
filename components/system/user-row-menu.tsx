'use client';

import { MoreHorizontal } from 'lucide-react';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { forgotPassword } from '@/lib/api/auth';
import { executeRecaptcha } from '@/lib/recaptcha';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

type Props = {
  userId: string;
  userEmail: string;
};

/** Row "⋯" menu on Platform Users. It opens over the table so no row or scroll area cuts it off. */
export function UserRowMenu({ userId, userEmail }: Props) {
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  async function handleReset() {
    setBusy(true);
    try {
      const captchaToken = await executeRecaptcha('forgot_password');
      if (!captchaToken) {
        toast.error('Security check failed. Please try again.');
        return;
      }
      await forgotPassword(userEmail, captchaToken);
      toast.success(`Password reset email sent to ${userEmail}.`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Could not send password reset email.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="Row actions"
          disabled={busy}
          className="flex size-7 items-center justify-center rounded-[6px] text-brand-gray-500 transition-colors hover:bg-[#f2f2f2] disabled:opacity-50"
        >
          <MoreHorizontal className="size-4" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-[160px]">
        <DropdownMenuItem
          className="text-[12px]"
          onSelect={() => router.push(`/system/platform-users/${encodeURIComponent(userId)}`)}
        >
          View details
        </DropdownMenuItem>
        <DropdownMenuItem className="text-[12px]" onSelect={() => void handleReset()}>
          Reset Password
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

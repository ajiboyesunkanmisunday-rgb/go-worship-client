'use client';

import { MoreHorizontal } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { forgotPassword } from '@/lib/api/auth';
import { executeRecaptcha } from '@/lib/recaptcha';

type Props = {
  userId: string;
  userEmail: string;
};

/** Row "⋯" menu on Platform Users (System board). */
export function UserRowMenu({ userId, userEmail }: Props) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    if (!open) return;
    function onDown(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  const ITEMS = [
    { key: 'view',       label: 'View details' },
    { key: 'reset',      label: 'Reset Password' },
  ];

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

  function handleClick(key: string) {
    setOpen(false);
    switch (key) {
      case 'view':
        router.push(`/system/platform-users/${encodeURIComponent(userId)}`);
        break;
      case 'reset':
        void handleReset();
        break;
    }
  }

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        aria-label="Row actions"
        disabled={busy}
        onClick={() => setOpen((v) => !v)}
        className="flex size-7 items-center justify-center rounded-[6px] text-brand-gray-500 transition-colors hover:bg-[#f2f2f2] disabled:opacity-50"
      >
        <MoreHorizontal className="size-4" />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-[calc(100%+4px)] z-40 w-[160px] rounded-[10px] border border-[#ededed] bg-white p-1.5 shadow-[0_10px_30px_rgba(0,0,0,0.14)]"
        >
          {ITEMS.map((it) => (
            <button
              key={it.key}
              type="button"
              role="menuitem"
              onClick={() => handleClick(it.key)}
              className="block w-full rounded-[6px] px-3 py-2 text-left text-[12px] text-[#333] transition-colors hover:bg-[#f4f7ff]"
            >
              {it.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

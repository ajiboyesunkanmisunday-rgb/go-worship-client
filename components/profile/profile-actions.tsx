'use client';

import { useState } from 'react';
import { ConfirmModal } from '../shared/confirm-modal';
import { useSignOut } from '../shared/use-sign-out';

export function ProfileActions() {
  const signOut = useSignOut();
  const [logoutOpen, setLogoutOpen] = useState(false);

  return (
    <div className="flex w-full items-center justify-center gap-4 pt-2">
      <button
        type="button"
        onClick={() => setLogoutOpen(true)}
        className="h-[56px] w-full max-w-[244px] rounded-[5px] bg-brand-blue text-[16px] font-semibold text-white transition-colors hover:bg-brand-blue/90 lg:text-[17px]"
      >
        Log out
      </button>

      <ConfirmModal
        open={logoutOpen}
        title="Log out?"
        description="You will need to sign in again to continue."
        confirmLabel="Log out"
        onOpenChange={setLogoutOpen}
        onConfirm={() => {
          setLogoutOpen(false);
          void signOut();
        }}
      />
    </div>
  );
}

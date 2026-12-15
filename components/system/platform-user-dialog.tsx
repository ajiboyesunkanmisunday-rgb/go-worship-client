'use client';

import * as Dialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { PlatformUserDetail } from './platform-user-detail';

/** One platform user's details, over the list of platform users. */
export function PlatformUserDialog({ id, onClose }: { id: string; onClose: () => void }) {
  return (
    <Dialog.Root open onOpenChange={(open) => { if (!open) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed top-1/2 left-1/2 z-50 max-h-[92vh] w-[96%] max-w-[760px] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-[16px] bg-white px-4 pb-6 sm:px-6"
        >
          <Dialog.Title className="sr-only">Platform user details</Dialog.Title>
          <div className="sticky top-0 z-10 flex items-center justify-between bg-white py-3">
            <p className="text-[18px] font-bold">Platform user details</p>
            <Dialog.Close
              aria-label="Close"
              className="flex size-9 items-center justify-center rounded-full border border-[#ddd] hover:bg-[#f6f8fb]"
            >
              <X className="size-4" />
            </Dialog.Close>
          </div>
          <PlatformUserDetail key={id} id={id} inDialog />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

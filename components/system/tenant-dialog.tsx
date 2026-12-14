'use client';

import * as Dialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { TenantDetail } from './tenant-detail';

/** One tenant's details, over the list of tenants. */
export function TenantDialog({
  id,
  onClose,
  onChanged,
}: {
  id: string;
  onClose: () => void;
  onChanged: () => void;
}) {
  return (
    <Dialog.Root open onOpenChange={(open) => { if (!open) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed top-1/2 left-1/2 z-50 max-h-[92vh] w-[96%] max-w-[1040px] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-[16px] bg-white px-4 pb-6 sm:px-6"
        >
          <Dialog.Title className="sr-only">Tenant details</Dialog.Title>
          <div className="sticky top-0 z-10 flex justify-end bg-white py-3">
            <Dialog.Close
              aria-label="Close"
              className="flex size-9 items-center justify-center rounded-full border border-[#ddd] hover:bg-[#f6f8fb]"
            >
              <X className="size-4" />
            </Dialog.Close>
          </div>
          <TenantDetail key={id} id={id} inDialog onChanged={onChanged} />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

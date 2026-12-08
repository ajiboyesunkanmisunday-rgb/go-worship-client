'use client';

import * as Dialog from '@radix-ui/react-dialog';
import { Button } from '@/components/ui/button';
import { XCircle } from 'lucide-react';

export type ActionErrorModalProps = {
  open: boolean;
  onOpenChange(v: boolean): void;
  message?: string;
};

/** Error modal shown when a sensitive action fails (e.g. invalid TOTP code). */
export function ActionErrorModal({
  open,
  onOpenChange,
  message,
}: ActionErrorModalProps) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <Dialog.Content className="fixed top-1/2 left-1/2 z-50 flex max-h-[90vh] w-[90%] max-w-[400px] -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-5 rounded-[16px] bg-white px-7 py-8 shadow-xl data-[state=open]:animate-in data-[state=open]:zoom-in-95">
          <XCircle className="size-14 text-[#ef4444]" strokeWidth={1.5} />

          <div className="text-center">
            <Dialog.Title className="text-[20px] font-bold text-[#111]">
              Action needs attention
            </Dialog.Title>
            <Dialog.Description className="mt-2 text-[14px] leading-relaxed text-brand-gray-600">
              {message ?? 'This action could not be completed.'}
            </Dialog.Description>
          </div>

          <Button
            size="lg"
            className="h-[48px] w-full bg-[#ef4444] hover:bg-[#dc2626] focus-visible:ring-[#ef4444]"
            onClick={() => onOpenChange(false)}
          >
            Done
          </Button>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

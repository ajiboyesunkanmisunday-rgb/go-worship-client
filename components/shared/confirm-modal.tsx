'use client';

import * as Dialog from '@radix-ui/react-dialog';
import { CircleHelp, TriangleAlert } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';

type ConfirmModalProps = {
  open: boolean;
  onOpenChange(open: boolean): void;
  onConfirm(): void;
  title?: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  busy?: boolean;
  children?: ReactNode;
};

/** The one confirmation dialog for actions that change or remove something. */
export function ConfirmModal({
  open,
  onOpenChange,
  onConfirm,
  title = 'Are you sure?',
  description = 'This action cannot be undone.',
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  busy = false,
  children,
}: ConfirmModalProps) {
  const Icon = destructive ? TriangleAlert : CircleHelp;
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <Dialog.Content className="fixed top-1/2 left-1/2 z-50 flex w-[92%] max-w-[420px] -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-3 rounded-[16px] bg-white px-6 py-8 text-center data-[state=open]:animate-in data-[state=open]:zoom-in-95">
          <span
            aria-hidden="true"
            className={
              destructive
                ? 'flex size-12 items-center justify-center rounded-full bg-brand-red/10 text-brand-red'
                : 'flex size-12 items-center justify-center rounded-full bg-brand-blue/10 text-brand-blue'
            }
          >
            <Icon className="size-6" />
          </span>
          <Dialog.Title className="text-section-title">{title}</Dialog.Title>
          <Dialog.Description className="max-w-[320px] text-[14px] leading-5 text-brand-gray-500">
            {description}
          </Dialog.Description>
          {children}
          <div className="mt-3 flex w-full flex-col-reverse gap-3 sm:flex-row sm:justify-center">
            <Button variant="outline" size="lg" onClick={() => onOpenChange(false)} className="sm:min-w-[120px]">
              {cancelLabel}
            </Button>
            <Button
              variant={destructive ? 'destructive' : 'default'}
              size="lg"
              isLoading={busy}
              onClick={onConfirm}
              className="sm:min-w-[120px]"
            >
              {confirmLabel}
            </Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

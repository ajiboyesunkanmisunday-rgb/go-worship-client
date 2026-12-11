'use client';

import * as Dialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';

/** A pop-up showing one record. */
export function DetailsDialog({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <Dialog.Root open onOpenChange={(open) => { if (!open) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed top-1/2 left-1/2 z-50 max-h-[85vh] w-[94%] max-w-[520px] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-[16px] bg-white p-6"
        >
          <div className="flex items-start justify-between gap-3">
            <Dialog.Title className="text-[18px] font-bold">{title}</Dialog.Title>
            <Dialog.Close aria-label="Close" className="flex size-8 shrink-0 items-center justify-center rounded-full border border-[#ddd]">
              <X className="size-4" />
            </Dialog.Close>
          </div>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/** Labelled values; an empty one shows a dash. */
export function DetailList({ rows }: { rows: ReadonlyArray<readonly [string, React.ReactNode]> }) {
  return (
    <dl className="mt-4 grid gap-3 text-[13px]">
      {rows.map(([label, value]) => (
        <div key={label} className="grid grid-cols-[120px_1fr] gap-3">
          <dt className="text-brand-gray-500">{label}</dt>
          <dd className="min-w-0 break-words">{value || '—'}</dd>
        </div>
      ))}
    </dl>
  );
}

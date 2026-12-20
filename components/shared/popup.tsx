'use client';

import * as Dialog from '@radix-ui/react-dialog';
import { ArrowLeft, X } from 'lucide-react';
import { usePathname, useRouter } from 'next/navigation';
import { createContext, useContext, useEffect, useState } from 'react';
import { announcePopupClosed } from '@/lib/popup-closed';
import { cn } from '@/lib/utils';

const InPopup = createContext(false);

export const useInPopup = () => useContext(InPopup);

/** Leaves a form or record: closes the pop-up it is in, otherwise opens `href`. */
export function useLeave() {
  const router = useRouter();
  const inPopup = useInPopup();
  return (href: string) => (inPopup ? router.back() : router.push(href));
}

/** A page's back arrow. A pop-up has a close button that does the same, so it draws none. */
export function BackArrow({ onClick }: { onClick: () => void }) {
  const inPopup = useInPopup();
  if (inPopup) return null;
  return (
    <button type="button" onClick={onClick} aria-label="Go back" className="w-fit text-black transition-opacity hover:opacity-70">
      <ArrowLeft className="size-6" />
    </button>
  );
}

function AnnounceOnClose() {
  useEffect(() => () => announcePopupClosed(), []);
  return null;
}

/**
 * Holds a page opened over the one that linked to it. The router keeps a pop-up
 * mounted after a link leads elsewhere, so it is shown only at its own address.
 */
export function Popup({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [openedAt] = useState(pathname);
  if (pathname !== openedAt) return null;
  return (
    <InPopup.Provider value>
      <AnnounceOnClose />
      {children}
    </InPopup.Provider>
  );
}

/** The frame for a record, form or history shown over a list. */
export function RecordDialog({
  title,
  onClose,
  size = 'medium',
  children,
}: {
  title: string;
  onClose: () => void;
  size?: 'medium' | 'large';
  children: React.ReactNode;
}) {
  return (
    <Dialog.Root open onOpenChange={(open) => { if (!open) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40" />
        <Dialog.Content
          aria-describedby={undefined}
          className={cn(
            // The dialog carries the title, so the page inside drops its own.
            'fixed top-1/2 left-1/2 z-50 max-h-[92vh] w-[96%] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-[16px] bg-white px-4 pb-6 sm:px-6 [&_[data-page-heading]]:hidden',
            size === 'large' ? 'max-w-[1040px]' : 'max-w-[760px]'
          )}
        >
          <div className="sticky top-0 z-10 flex items-center justify-between gap-3 bg-white py-3">
            <Dialog.Title className="text-[18px] font-bold">{title}</Dialog.Title>
            <Dialog.Close
              aria-label="Close"
              className="flex size-9 shrink-0 items-center justify-center rounded-full border border-[#ddd] hover:bg-[#f6f8fb]"
            >
              <X className="size-4" />
            </Dialog.Close>
          </div>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

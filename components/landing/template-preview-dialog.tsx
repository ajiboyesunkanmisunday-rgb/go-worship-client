'use client';

import * as Dialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { LoadError } from '@/components/shared/load-error';
import type { TemplateAudience } from '@/lib/api/template-design';
import { useLoad } from '@/lib/api/use-load';
import { TemplateThumbnail } from './template-thumbnail';

/** Shows what a saved template looks like. `load` must keep the same identity between renders. */
export function TemplatePreviewDialog({
  name,
  audience,
  load,
  onClose,
}: {
  name: string;
  audience: TemplateAudience;
  load: () => Promise<unknown>;
  onClose: () => void;
}) {
  const content = useLoad(load);

  return (
    <Dialog.Root open onOpenChange={(v) => { if (!v) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed top-1/2 left-1/2 z-50 w-[96%] max-w-[860px] max-h-[90vh] overflow-y-auto -translate-x-1/2 -translate-y-1/2 rounded-[16px] bg-white p-6"
        >
          <div className="mb-4 flex items-start justify-between gap-3">
            <Dialog.Title className="text-[18px] font-bold">{name}</Dialog.Title>
            <Dialog.Close
              aria-label="Close"
              className="flex size-8 shrink-0 items-center justify-center rounded-full border border-[#ddd]"
            >
              <X className="size-4" />
            </Dialog.Close>
          </div>
          {content.failed ? (
            <LoadError message="The template could not be loaded." onRetry={content.reload} />
          ) : content.loading ? (
            <p role="status" className="py-16 text-center text-[13px] text-brand-gray-500">Loading…</p>
          ) : (
            <TemplateThumbnail
              content={content.data}
              name={name}
              audience={audience}
              className="rounded-[10px] border border-[#EDEDED]"
            />
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

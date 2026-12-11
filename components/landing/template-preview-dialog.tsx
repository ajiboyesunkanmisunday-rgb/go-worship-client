'use client';

import * as Dialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { LoadError } from '@/components/shared/load-error';
import type { TemplateAudience } from '@/lib/api/template-design';
import { useLoad } from '@/lib/api/use-load';
import { TemplateSiteViewer } from './template-site-viewer';

/** Shows every page of a saved template. `load` must keep the same identity between renders. */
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
          className="fixed inset-2 z-50 flex flex-col overflow-hidden rounded-[16px] bg-white sm:inset-5"
        >
          <div className="flex items-center gap-3 border-b border-[#eee] px-4 py-3">
            <Dialog.Title className="mr-auto text-[17px] font-bold">{name}</Dialog.Title>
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
            <TemplateSiteViewer name={name} content={content.data} audience={audience} />
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

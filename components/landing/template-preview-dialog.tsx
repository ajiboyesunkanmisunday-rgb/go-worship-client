'use client';

import { useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { LoadError } from '@/components/shared/load-error';
import type { TemplateAudience } from '@/lib/api/template-design';
import { useLoad } from '@/lib/api/use-load';
import { PreviewControls, PreviewFrame, SCREENS, type Screen } from './preview-frame';
import { getPublicSite, previewContext, templatePageList, TemplateSitePreview } from './template-site-preview';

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
  const site = useLoad(getPublicSite);
  const [page, setPage] = useState('');
  const [screen, setScreen] = useState<Screen>('desktop');

  return (
    <Dialog.Root open onOpenChange={(v) => { if (!v) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed inset-2 z-50 flex flex-col overflow-hidden rounded-[16px] bg-white sm:inset-5"
        >
          <div className="flex flex-wrap items-center gap-3 border-b border-[#eee] px-4 py-3">
            <Dialog.Title className="mr-auto text-[17px] font-bold">{name}</Dialog.Title>
            {!!content.data && (
              <PreviewControls
                pages={templatePageList(content.data)}
                page={page}
                onPage={setPage}
                screen={screen}
                onScreen={setScreen}
              />
            )}
            <Dialog.Close
              aria-label="Close"
              className="flex size-8 shrink-0 items-center justify-center rounded-full border border-[#ddd]"
            >
              <X className="size-4" />
            </Dialog.Close>
          </div>
          <div className="min-h-0 flex-1 bg-[#f2f3f7] p-3">
            {content.failed ? (
              <LoadError message="The template could not be loaded." onRetry={content.reload} />
            ) : content.loading || site.loading ? (
              <p role="status" className="py-16 text-center text-[13px] text-brand-gray-500">Loading…</p>
            ) : (
              <PreviewFrame
                key={page}
                title={`Preview of the ${name} template`}
                width={SCREENS[screen].width}
              >
                <TemplateSitePreview context={previewContext(site.data, content.data, audience)} page={page} />
              </PreviewFrame>
            )}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

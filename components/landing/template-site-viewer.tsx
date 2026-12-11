'use client';

import { useState } from 'react';
import type { TemplateAudience } from '@/lib/api/template-design';
import { useLoad } from '@/lib/api/use-load';
import { PreviewControls, PreviewFrame, SCREENS, type Screen } from './preview-frame';
import { getPublicSite, previewContext, templatePageList, TemplateSitePreview } from './template-site-preview';

/** Every page of a template at desktop, tablet or phone width. Fills the height it is given. */
export function TemplateSiteViewer({
  name,
  content,
  audience,
}: {
  name: string;
  content: unknown;
  audience: TemplateAudience;
}) {
  const site = useLoad(getPublicSite);
  const [page, setPage] = useState('');
  const [screen, setScreen] = useState<Screen>('desktop');

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex flex-wrap items-center gap-3 border-b border-[#eee] px-4 py-2.5">
        <PreviewControls
          pages={templatePageList(content)}
          page={page}
          onPage={setPage}
          screen={screen}
          onScreen={setScreen}
        />
      </div>
      <div className="min-h-0 flex-1 bg-[#f2f3f7] p-3">
        {site.loading ? (
          <p role="status" className="py-16 text-center text-[13px] text-brand-gray-500">Loading…</p>
        ) : (
          <PreviewFrame key={page} title={`Preview of the ${name} template`} width={SCREENS[screen].width}>
            <TemplateSitePreview context={previewContext(site.data, content, audience)} page={page} />
          </PreviewFrame>
        )}
      </div>
    </div>
  );
}

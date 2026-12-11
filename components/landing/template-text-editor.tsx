'use client';

import { useCallback, useRef, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { toast } from 'sonner';
import { RotateCcw, X } from 'lucide-react';
import { useStepUp } from '@/components/ministry/use-step-up';
import { ConfirmModal } from '@/components/shared/confirm-modal';
import { LoadError } from '@/components/shared/load-error';
import { getTemplateContent, saveTemplateDraft } from '@/lib/api/template-draft';
import type { TemplateAudience } from '@/lib/api/template-design';
import { useLoad } from '@/lib/api/use-load';
import {
  markedFields,
  markText,
  needsNewVersion,
  setText,
  textDraft,
  textFields,
  type EditableTemplate,
} from '@/lib/template-text';
import { PreviewControls, PreviewFrame, SCREENS, type Screen } from './preview-frame';
import { getPublicSite, previewContext, templatePageList, TemplateSitePreview } from './template-site-preview';

type Content = Record<string, unknown>;

/** The field a clicked part of the preview shows, if it shows exactly one. */
function fieldAt(target: Element): number | undefined {
  for (let element: Element | null = target; element; element = element.parentElement) {
    const found = markedFields(element.textContent ?? '');
    if (found.length === 1) return found[0];
    // A button of the site's own must not pick up its neighbor's text.
    if (found.length > 1 || element.matches('a, button')) return undefined;
  }
  return undefined;
}

const snippet = (value: string) => (value.length > 40 ? `${value.slice(0, 40)}…` : value || '(empty)');

/**
 * Changes the wording of a template on a live preview of the website: select a
 * piece of text, type, and save it as a draft.
 */
export function TemplateTextEditor({
  template,
  installed,
  audience,
  onSaved,
  onClose,
}: {
  template: EditableTemplate & { id: string };
  /** Every installed template, so a new version gets a number of its own. */
  installed: EditableTemplate[];
  audience: TemplateAudience;
  onSaved: () => void;
  onClose: () => void;
}) {
  const stored = useLoad(useCallback(() => getTemplateContent(audience, template.id), [audience, template.id]));
  const site = useLoad(getPublicSite);
  const [edited, setEdited] = useState<Content>();
  const [page, setPage] = useState('');
  const [screen, setScreen] = useState<Screen>(() => (window.innerWidth < 640 ? 'phone' : 'desktop'));
  const [selected, setSelected] = useState<number>();
  // Field numbers on the page being shown, as "3,4,9".
  const [shown, setShown] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmingClose, setConfirmingClose] = useState(false);
  const scrollToSelected = useRef(false);
  const { runWithStepUp, stepUpDialog } = useStepUp();

  const content = edited ?? stored.data;
  const fields = textFields(content);
  const original = textFields(stored.data);
  const changed = fields.filter((field, i) => field.value !== original[i]?.value).length;
  const field = selected === undefined ? undefined : fields[selected];
  const listed = shown ? shown.split(',').map(Number) : [];
  if (selected !== undefined && !listed.includes(selected)) listed.push(selected);

  const readPreview = (body: HTMLElement) => {
    body.querySelectorAll('details').forEach((details) => {
      details.open = true;
    });
    const found = [...new Set(markedFields(body.textContent ?? ''))].sort((a, b) => a - b).join(',');
    setShown(found);

    body.querySelectorAll('[data-editing]').forEach((element) => element.removeAttribute('data-editing'));
    if (selected === undefined) return;
    const walker = body.ownerDocument.createTreeWalker(body, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (!markedFields(node.textContent ?? '').includes(selected) || !node.parentElement) continue;
      node.parentElement.setAttribute('data-editing', '');
      if (scrollToSelected.current) {
        scrollToSelected.current = false;
        const view = body.ownerDocument.defaultView;
        view?.scrollTo({ top: node.parentElement.getBoundingClientRect().top + view.scrollY - view.innerHeight / 2 });
      }
    }
  };

  const showPage = (next: string) => {
    setPage(next);
    setSelected(undefined);
    setShown('');
  };

  const requestClose = () => {
    if (changed) setConfirmingClose(true);
    else onClose();
  };

  const save = async () => {
    if (!content) return;
    const draft = textDraft(
      template,
      content,
      installed,
      audience === 'platform' ? 'SYSTEM_DEFAULT' : 'TENANT_CUSTOMIZED'
    );
    setSaving(true);
    try {
      await runWithStepUp(
        () => saveTemplateDraft(audience, template.id, draft),
        () => {
          toast.success(
            draft.isNewVersion
              ? `Saved as draft version ${draft.metadata.templateVersion}. Publish it to change the website.`
              : 'Draft saved. Publish it to change the website.'
          );
          onSaved();
          onClose();
        }
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'The text could not be saved.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog.Root open onOpenChange={(open) => { if (!open) requestClose(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40" />
        <Dialog.Content
          aria-describedby={undefined}
          onPointerDownOutside={(e) => e.preventDefault()}
          className="fixed inset-2 z-50 flex flex-col overflow-hidden rounded-[16px] bg-white sm:inset-5"
        >
          <div className="flex flex-wrap items-center gap-3 border-b border-[#eee] px-4 py-3">
            <Dialog.Title className="mr-auto text-[17px] font-bold">Edit text: {template.name}</Dialog.Title>
            {content && (
              <PreviewControls
                pages={templatePageList(content)}
                page={page}
                onPage={showPage}
                screen={screen}
                onScreen={setScreen}
              />
            )}
            <button
              type="button"
              onClick={requestClose}
              aria-label="Close"
              className="flex size-8 shrink-0 items-center justify-center rounded-full border border-[#ddd]"
            >
              <X className="size-4" />
            </button>
          </div>

          {stored.failed ? (
            <div className="p-6">
              <LoadError message="The template could not be loaded." onRetry={stored.reload} />
            </div>
          ) : !content || site.loading ? (
            <p role="status" className="py-16 text-center text-[13px] text-brand-gray-500">Loading…</p>
          ) : (
            <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
              <div className="min-h-0 flex-1 bg-[#f2f3f7] p-3">
                <PreviewFrame
                  key={page}
                  title="Website preview. Select any text to edit it."
                  width={SCREENS[screen].width}
                  onRender={readPreview}
                  onPick={(target) => {
                    const found = fieldAt(target);
                    if (found !== undefined) setSelected(found);
                  }}
                >
                  <TemplateSitePreview context={previewContext(site.data, markText(content, selected), audience)} page={page} />
                </PreviewFrame>
              </div>

              <div className="flex max-h-[45%] shrink-0 flex-col gap-3 overflow-y-auto border-t border-[#eee] p-4 lg:max-h-none lg:w-[340px] lg:border-l lg:border-t-0">
                <p className="text-[13px] text-brand-gray-500">
                  Select any text on the preview, or choose it from this list.
                </p>
                <label className="flex flex-col gap-1.5 text-[13px] font-medium">
                  Text to edit
                  <select
                    value={selected ?? ''}
                    onChange={(e) => {
                      scrollToSelected.current = true;
                      setSelected(e.target.value === '' ? undefined : Number(e.target.value));
                    }}
                    className="h-[42px] rounded-[8px] border border-[#ddd] bg-white px-2 text-[13px] font-normal outline-none focus:border-brand-blue"
                  >
                    <option value="">Choose text</option>
                    {listed.map((i) => (
                      <option key={i} value={i}>
                        {fields[i]?.name}: {snippet(fields[i]?.value ?? '')}
                      </option>
                    ))}
                  </select>
                </label>
                {field && selected !== undefined && (
                  <>
                    <label className="flex flex-col gap-1.5 text-[13px] font-medium">
                      {field.name}
                      <textarea
                        value={field.value}
                        maxLength={field.limit}
                        rows={field.limit > 160 ? 8 : 3}
                        onChange={(e) => setEdited(setText(content, field.path, e.target.value))}
                        className="resize-y rounded-[8px] border border-[#ddd] px-3 py-2.5 text-[14px] font-normal leading-relaxed outline-none focus:border-brand-blue"
                      />
                    </label>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-brand-gray-500">
                      <span>
                        {field.value.length} of {field.limit} characters
                      </span>
                      {field.value !== original[selected]?.value && (
                        <button
                          type="button"
                          onClick={() => setEdited(setText(content, field.path, original[selected].value))}
                          className="flex items-center gap-1 font-medium text-brand-blue hover:opacity-70"
                        >
                          <RotateCcw aria-hidden="true" className="size-3.5" />
                          Undo changes to this text
                        </button>
                      )}
                    </div>
                    {!field.value && (
                      <p className="text-[12px] text-[#b45309]">Left empty, this is not shown on the website.</p>
                    )}
                  </>
                )}
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-[#eee] px-4 py-3">
            <p className="mr-auto text-[12px] text-brand-gray-500">
              {needsNewVersion(template)
                ? 'This version is published, so saving makes a new draft. Publish the draft to change the website.'
                : 'Saving updates this draft. Publish it to change the website.'}
            </p>
            <button type="button" onClick={requestClose} className="text-[13px] text-brand-gray-500 hover:opacity-70">
              Cancel
            </button>
            <button
              type="button"
              onClick={() => void save()}
              disabled={!changed || saving}
              className="h-[40px] rounded-[8px] bg-brand-blue px-5 text-[13px] font-medium text-white disabled:opacity-50"
            >
              {saving ? 'Saving…' : changed ? `Save draft (${changed} ${changed === 1 ? 'change' : 'changes'})` : 'Save draft'}
            </button>
          </div>

          <ConfirmModal open={confirmingClose} onOpenChange={setConfirmingClose} onConfirm={onClose} />
          {stepUpDialog}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

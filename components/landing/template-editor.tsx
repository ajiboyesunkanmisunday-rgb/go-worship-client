'use client';

import { useCallback, useRef, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { toast } from 'sonner';
import { RotateCcw, X } from 'lucide-react';
import { useStepUp } from '@/components/ministry/use-step-up';
import { ConfirmModal } from '@/components/shared/confirm-modal';
import { LoadError } from '@/components/shared/load-error';
import { chosenPhotos, templatePhotos, uploadedImage, type PhotoSlot } from '@/lib/api/site-photos';
import { getTemplateContent, saveTemplateDraft } from '@/lib/api/template-draft';
import { templateDesign, themeColours, type TemplateAudience } from '@/lib/api/template-design';
import { useLoad } from '@/lib/api/use-load';
import { pageColours, savedColours, SITE_COLOURS, type ColourKey } from '@/lib/site-colours';
import { wordEntries } from '@/lib/site-text';
import { fitIssues } from '@/lib/text-fit';
import {
  markedFields,
  markText,
  needsNewVersion,
  setText,
  textDraft,
  textFields,
  textLength,
  textProblems,
  tidyWords,
  type EditableTemplate,
} from '@/lib/template-text';
import { cn } from '@/lib/utils';
import { PreviewControls, PreviewFrame, SCREENS, type Screen } from './preview-frame';
import { TemplateColourPanel } from './template-colour-panel';
import { TemplateFitCheck } from './template-fit-check';
import { TemplatePicturePanel } from './template-picture-panel';
import { editablePageList, getPublicSite, previewContext, TemplateSitePreview } from './template-site-preview';
import { ListSkeleton } from '@/components/shared/list-skeleton';

type Content = Record<string, unknown>;

const TABS = { text: 'Text', colours: 'Colors', pictures: 'Pictures' } as const;

/** `content` with one entry of a `metadata` group set, or removed without a value. */
function withMetadata(content: Content, group: string, key: string, value?: string): Content {
  const metadata = { ...((content.metadata ?? {}) as Content) };
  const entries = { ...((metadata[group] ?? {}) as Content) };
  if (value) entries[key] = value;
  else delete entries[key];
  if (Object.keys(entries).length) metadata[group] = entries;
  else delete metadata[group];
  return { ...content, metadata };
}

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
 * Changes a template's wording, colors and pictures on a live preview of the
 * website, and saves them as a draft.
 */
export function TemplateEditor({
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
  const [tab, setTab] = useState<keyof typeof TABS>('text');
  const [checking, setChecking] = useState(false);
  const [issues, setIssues] = useState<string[]>([]);
  const scrollToSelected = useRef(false);
  const { runWithStepUp, stepUpDialog } = useStepUp();

  const content = edited ?? stored.data;
  const words = wordEntries(stored.data, audience, templateDesign(stored.data).layout);
  const fields = textFields(content, words);
  const original = textFields(stored.data, words);
  const textChanged = (i: number) => fields[i].value !== original[i]?.value;
  const colours = savedColours(content);
  const photos = chosenPhotos(content);
  const changed =
    fields.filter((_, i) => textChanged(i)).length +
    SITE_COLOURS.filter(({ key }) => colours[key] !== savedColours(stored.data)[key]).length +
    (['hero', 'detail'] as PhotoSlot[]).filter((slot) => photos[slot] !== chosenPhotos(stored.data)[slot]).length;
  const field = selected === undefined ? undefined : fields[selected];
  const listed = shown ? shown.split(',').map(Number) : [];
  if (selected !== undefined && !listed.includes(selected)) listed.push(selected);

  const preview = content && previewContext(site.data, markText(content, selected, words), audience);
  const brand = preview ? preview.branding : undefined;
  const unchosen = themeColours({ ...templateDesign(content), colours: undefined }, brand);
  const fromBrand = pageColours(undefined, brand);
  const standardColours = Object.fromEntries(
    SITE_COLOURS.map((colour) => [
      colour.key,
      'standard' in colour ? (fromBrand[colour.key] ?? colour.standard) : unchosen[colour.key],
    ])
  ) as Record<ColourKey, string>;
  const reply = (site.data as { data?: unknown } | undefined)?.data ?? site.data;
  const uploadedHero = uploadedImage((reply as { brand?: unknown } | undefined)?.brand, ['OG_IMAGE']);

  const edit = (next: Content) => {
    setEdited(next);
    setIssues([]);
  };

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

  const saveDraft = async () => {
    if (!content) return;
    const draft = textDraft(
      template,
      tidyWords(content, words),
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
      toast.error(err instanceof Error ? err.message : 'The template could not be saved.');
    } finally {
      setSaving(false);
    }
  };

  /* A template that declares the server's text policy is measured whole; on any other, only what changed. */
  const measured = () => {
    const whole = (content?.metadata as Content | undefined)?.visualTextPolicyVersion === 1;
    return new Set(fields.flatMap((_, i) => (whole || textChanged(i) ? [i] : [])));
  };

  const save = () => {
    const problems = textProblems(content, fields, textChanged);
    setIssues(problems);
    if (problems.length) return;
    if (measured().size) setChecking(true);
    else void saveDraft();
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
            <Dialog.Title className="mr-auto text-[17px] font-bold">Edit template: {template.name}</Dialog.Title>
            <button
              type="button"
              onClick={requestClose}
              aria-label="Close"
              className="flex size-8 shrink-0 items-center justify-center rounded-full border border-[#ddd] sm:order-last"
            >
              <X className="size-4" />
            </button>
            {content && (
              // On a phone the close button stays beside the title and these take the next row.
              <div className="order-last w-full sm:order-none sm:w-auto">
                <PreviewControls
                  pages={editablePageList(content, audience)}
                  page={page}
                  onPage={showPage}
                  screen={screen}
                  onScreen={setScreen}
                />
              </div>
            )}
          </div>

          {stored.failed ? (
            <div className="p-6">
              <LoadError message="The template could not be loaded." onRetry={stored.reload} />
            </div>
          ) : !content || site.loading ? (
            <ListSkeleton />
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
                    if (found === undefined) return;
                    setTab('text');
                    setSelected(found);
                  }}
                >
                  <TemplateSitePreview context={preview!} page={page} />
                </PreviewFrame>
              </div>

              <div className="flex max-h-[45%] shrink-0 flex-col gap-3 overflow-y-auto border-t border-[#eee] p-4 lg:max-h-none lg:w-[340px] lg:border-l lg:border-t-0">
                <div role="group" aria-label="What to edit" className="flex shrink-0 rounded-[8px] border border-[#ddd] p-0.5">
                  {(Object.keys(TABS) as (keyof typeof TABS)[]).map((key) => (
                    <button
                      key={key}
                      type="button"
                      aria-pressed={tab === key}
                      onClick={() => setTab(key)}
                      className={cn(
                        'h-8 flex-1 rounded-[6px] text-[12px] font-medium',
                        tab === key ? 'bg-brand-blue text-white' : 'text-brand-gray-500 hover:bg-[#f5f5f5]'
                      )}
                    >
                      {TABS[key]}
                    </button>
                  ))}
                </div>
                {issues.length > 0 && (
                  <ul role="alert" className="flex flex-col gap-1 rounded-[8px] bg-[#fff4e5] p-3 text-[12px] text-[#8a4b00]">
                    {issues.map((issue) => (
                      <li key={issue}>{issue}</li>
                    ))}
                  </ul>
                )}
                {tab === 'colours' && (
                  <TemplateColourPanel
                    chosen={colours}
                    standard={standardColours}
                    onChange={(key, value) => edit(withMetadata(content, 'siteColors', key, value))}
                  />
                )}
                {tab === 'pictures' && (
                  <TemplatePicturePanel
                    shown={templatePhotos(content)}
                    chosen={photos}
                    uploadedHero={uploadedHero}
                    brandingHref={audience === 'platform' ? '/system/branding' : '/ministry/branding'}
                    onChange={(slot, photo) => edit(withMetadata(content, 'siteImages', slot, photo))}
                  />
                )}
                {tab === 'text' && (
                  <>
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
                    className="h-10 rounded-[8px] border border-[#ddd] bg-white px-2 text-[13px] font-normal outline-none focus:border-brand-blue"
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
                        aria-invalid={textLength(field.value) > field.limit}
                        rows={field.limit > 160 ? 8 : 3}
                        onChange={(e) => edit(setText(content, field.path, e.target.value))}
                        className="resize-y rounded-[8px] border border-[#ddd] px-3 py-2.5 text-[14px] font-normal leading-relaxed outline-none focus:border-brand-blue"
                      />
                    </label>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-brand-gray-500">
                      <span className={cn(textLength(field.value) > field.limit && 'font-semibold text-[#b3261e]')}>
                        {textLength(field.value)} of {field.limit} characters, up to {field.lines} lines
                      </span>
                      {field.value !== original[selected]?.value && (
                        <button
                          type="button"
                          onClick={() => edit(setText(content, field.path, original[selected].value))}
                          className="flex items-center gap-1 font-medium text-brand-blue hover:opacity-70"
                        >
                          <RotateCcw aria-hidden="true" className="size-3.5" />
                          Undo changes to this text
                        </button>
                      )}
                    </div>
                    {!field.value && (
                      <p className="text-[12px] text-[#b45309]">
                        {field.standard
                          ? `Left empty, the standard wording is shown: ${field.standard}`
                          : 'Left empty, this is not shown on the website.'}
                      </p>
                    )}
                  </>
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
              onClick={save}
              disabled={!changed || saving || checking}
              className="h-[40px] rounded-[8px] bg-brand-blue px-5 text-[13px] font-medium text-white disabled:opacity-50"
            >
              {checking ? 'Checking layout…' : saving ? 'Saving…' : changed ? `Save draft (${changed} ${changed === 1 ? 'change' : 'changes'})` : 'Save draft'}
            </button>
          </div>

          {checking && content && (
            <TemplateFitCheck
              pages={['', ...editablePageList(content, audience).map((p) => p.slug)]}
              render={(slug) => (
                <TemplateSitePreview
                  context={previewContext(site.data, markText(content, undefined, words), audience)}
                  page={slug}
                />
              )}
              measure={(body, width) => fitIssues(body, fields, measured(), width)}
              onDone={(found) => {
                setChecking(false);
                setIssues(found);
                if (found.length) toast.error('Some text does not fit. See the list beside the preview.');
                else void saveDraft();
              }}
            />
          )}
          <ConfirmModal
            open={confirmingClose}
            onOpenChange={setConfirmingClose}
            onConfirm={onClose}
            title="Leave without saving?"
            description="Your unsaved changes are lost."
            confirmLabel="Leave"
            cancelLabel="Keep editing"
            destructive
          />
          {stepUpDialog}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

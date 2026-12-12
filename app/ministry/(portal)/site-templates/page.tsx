'use client';

import { useCallback, useState } from 'react';
import { Globe, Library, Pencil, RefreshCw, Trash2, Type, X } from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/lib/utils';
import {
  getTenantSiteTemplates,
  getResolvedSiteTemplate,
  getSiteTemplateContent,
  publishSiteTemplate,
  updateSiteTemplate,
  createSiteTemplateVersion,
  deleteSiteTemplate,
  archiveSiteTemplate,
  unpublishSiteTemplate,
  type SiteTemplateContent,
  type SiteTemplate,
} from '@/lib/api/tenant';
import { useStepUp } from '@/components/ministry/use-step-up';
import { ConfirmModal } from '@/components/shared/confirm-modal';
import { LoadError } from '@/components/shared/load-error';
import { useLoad } from '@/lib/api/use-load';
import { TemplatePreviewDialog } from '@/components/landing/template-preview-dialog';
import { TemplateTextEditor } from '@/components/landing/template-text-editor';
import { toast } from 'sonner';
import { JsonFileInput } from '@/components/landing/json-file-input';
import { parseTemplateContent, requireSameTemplate, type TemplateFile } from '@/lib/template-content';
import { isPublishedTemplate, needsNewVersion, newVersionNumber } from '@/lib/template-text';
import * as Dialog from '@radix-ui/react-dialog';

function ContentModal({ template, onClose }: { template: SiteTemplate; onClose: () => void }) {
  const content = useLoad(
    useCallback(() => getSiteTemplateContent(template.id ?? ''), [template.id])
  );

  return (
    <Dialog.Root open onOpenChange={(v) => { if (!v) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40" />
        <Dialog.Content className="fixed top-1/2 left-1/2 z-50 w-[94%] max-w-[620px] max-h-[80vh] overflow-y-auto -translate-x-1/2 -translate-y-1/2 rounded-[16px] bg-white p-7">
          <div className="flex items-center justify-between mb-5">
            <Dialog.Title className="text-[18px] font-bold">Template Content</Dialog.Title>
            <Dialog.Close className="flex size-8 items-center justify-center rounded-full border border-[#ddd]"><X className="size-4" /></Dialog.Close>
          </div>
          <p className="mb-3 text-[13px] text-brand-gray-500">{template.name ?? template.code ?? template.templateType}</p>
          {content.failed ? (
            <LoadError message="The template content could not be loaded." onRetry={content.reload} />
          ) : !content.data ? (
            <p role="status" className="py-8 text-center text-[13px] text-brand-gray-500">Loading…</p>
          ) : (
            <pre className="rounded-[8px] bg-[#f6f8fc] p-4 text-[11px] overflow-x-auto whitespace-pre-wrap text-[#333]">
              {JSON.stringify(content.data, null, 2)}
            </pre>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/** A template's content as editable JSON, optionally replaced from a file. */
function DraftContent({ templateId, value, onChange, onFile }: {
  templateId: string;
  value: string | null;
  onChange: (json: string) => void;
  onFile: (file: TemplateFile) => void;
}) {
  const stored = useLoad(useCallback(() => getSiteTemplateContent(templateId), [templateId]));
  if (stored.failed) return <LoadError message="The template content could not be loaded." onRetry={stored.reload} />;
  if (!stored.data) return <p role="status" className="text-[13px] text-brand-gray-500">Loading content…</p>;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor="template-content" className="text-[13px] font-medium">Content (JSON)</label>
      <JsonFileInput onFile={onFile} />
      <textarea
        id="template-content"
        value={value ?? JSON.stringify(stored.data, null, 2)}
        onChange={(e) => onChange(e.target.value)}
        rows={8}
        spellCheck={false}
        className="resize-y rounded-[8px] border border-[#ddd] px-3 py-2.5 font-mono text-[12px] outline-none focus:border-brand-blue"
      />
    </div>
  );
}

/** `newVersion` is the version of a new draft made from `template`; without it the draft itself is saved. */
function EditModal({ template, newVersion, onClose, onSaved }: {
  template: SiteTemplate;
  newVersion?: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [templateVersion, setTemplateVersion] = useState(newVersion ?? '');
  const [contentJson, setContentJson] = useState<string | null>(null);
  const [form, setForm] = useState({ name: template.name ?? '', description: template.description ?? '', defaultThemeMode: template.defaultThemeMode ?? '' });
  const [saving, setSaving] = useState(false);
  const { runWithStepUp, stepUpDialog } = useStepUp();

  const fillFrom = (file: TemplateFile) => {
    requireSameTemplate(file, template);
    setContentJson(file.text);
    setForm((p) => ({ ...p, name: file.name ?? p.name, description: file.description ?? p.description }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!template.id) return;
    setSaving(true);
    try {
      const content = contentJson === null ? undefined : (parseTemplateContent(contentJson) as SiteTemplateContent);
      await runWithStepUp(
        () => newVersion
          ? createSiteTemplateVersion(template, form, templateVersion, content)
          : updateSiteTemplate(template, form, content),
        () => {
          toast.success(newVersion ? 'New draft version saved.' : 'Template updated.');
          onSaved();
          onClose();
        }
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : newVersion ? 'The new version could not be saved.' : 'Update failed.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog.Root open onOpenChange={(v) => { if (!v) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40" />
        <Dialog.Content className="fixed top-1/2 left-1/2 z-50 max-h-[90vh] w-[94%] max-w-[560px] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-[16px] bg-white p-7">
          <div className="flex items-center justify-between mb-5">
            <Dialog.Title className="text-[18px] font-bold">{newVersion ? 'Create new version' : 'Edit Template'}</Dialog.Title>
            <Dialog.Close className="flex size-8 items-center justify-center rounded-full border border-[#ddd]"><X className="size-4" /></Dialog.Close>
          </div>
          {newVersion && (
            <p className="mb-4 text-[13px] text-brand-gray-500">
              This is saved as a new draft. The current version does not change until the draft is published.
            </p>
          )}
          <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-4">
            {newVersion && (
              <label className="flex flex-col gap-1.5">
                <span className="text-[13px] font-medium">Version</span>
                <input value={templateVersion} onChange={(e) => setTemplateVersion(e.target.value)} required pattern="[0-9]+\.[0-9]+(\.[0-9]+)?" title="Numbers separated by dots, such as 1.0.1" className="h-[42px] rounded-[8px] border border-[#ddd] px-3 text-[13px] outline-none focus:border-brand-blue" />
              </label>
            )}
            <div className="flex flex-col gap-1.5">
              <label className="text-[13px] font-medium">Name</label>
              <input value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} className="h-[42px] rounded-[8px] border border-[#ddd] px-3 text-[13px] outline-none focus:border-brand-blue" />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-[13px] font-medium">Description</label>
              <textarea value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} rows={3} className="rounded-[8px] border border-[#ddd] px-3 py-2.5 text-[13px] outline-none focus:border-brand-blue resize-none" />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-[13px] font-medium">Default Theme Mode</label>
              <select value={form.defaultThemeMode} onChange={(e) => setForm((p) => ({ ...p, defaultThemeMode: e.target.value }))} className="h-[42px] rounded-[8px] border border-[#ddd] px-3 text-[13px] outline-none focus:border-brand-blue bg-white">
                <option value="">System default</option>
                <option value="LIGHT">Light</option>
                <option value="DARK">Dark</option>
              </select>
            </div>
            {template.id && (
              <DraftContent templateId={template.id} value={contentJson} onChange={setContentJson} onFile={fillFrom} />
            )}
            <div className="flex items-center justify-end gap-3 pt-1">
              <button type="button" onClick={onClose} className="text-[13px] text-brand-gray-500 hover:opacity-70">Cancel</button>
              <button type="submit" disabled={saving} className="h-[40px] rounded-[8px] bg-brand-blue px-5 text-[13px] font-medium text-white disabled:opacity-50">
                {saving ? 'Saving…' : 'Save'}
              </button>
            </div>
          </form>
          {stepUpDialog}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/** The changes that take a template out of use, each confirmed first. */
const REMOVALS = {
  unpublish: {
    run: unpublishSiteTemplate,
    done: 'Template unpublished.',
    failure: 'Could not unpublish the template.',
    warning: 'The template will go back to being a draft.',
  },
  archive: {
    run: archiveSiteTemplate,
    done: 'Template archived.',
    failure: 'Could not archive the template.',
    warning: 'The template will be archived and no longer offered.',
  },
  delete: {
    run: deleteSiteTemplate,
    done: 'Template deleted.',
    failure: 'Delete failed.',
    warning: 'The template will be deleted. This cannot be undone.',
  },
};

export default function MinistrySiteTemplatesPage() {
  const templates = useLoad(getTenantSiteTemplates);
  const current = useLoad(getResolvedSiteTemplate);
  const [viewContent, setViewContent] = useState<SiteTemplate | null>(null);
  const [previewTemplate, setPreviewTemplate] = useState<SiteTemplate | null>(null);
  const previewId = previewTemplate?.id ?? '';
  const loadPreview = useCallback(() => getSiteTemplateContent(previewId), [previewId]);
  const [editTemplate, setEditTemplate] = useState<SiteTemplate | null>(null);
  const [textTemplate, setTextTemplate] = useState<SiteTemplate | null>(null);
  const [pending, setPending] = useState<{ action: keyof typeof REMOVALS; id: string } | null>(null);
  const { runWithStepUp, stepUpDialog } = useStepUp();
  const resolved = current.data;
  const activeOwn = templates.data?.find((t) => t.id === resolved?.id && !t.system);

  const reload = () => {
    templates.reload();
    current.reload();
  };

  const change = async (action: () => Promise<unknown>, done: string, failure: string) => {
    try {
      await runWithStepUp(action, () => {
        toast.success(done);
        reload();
      });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : failure);
    }
  };

  const handlePublish = (id: string, checksum?: string) =>
    change(
      () => publishSiteTemplate(id, { expectedChecksum: checksum, makeDefault: true }),
      'Template published.',
      'Publish failed.'
    );

  const confirmPending = () => {
    if (!pending) return;
    const { action, id } = pending;
    setPending(null);
    const { run, done, failure } = REMOVALS[action];
    void change(() => run(id), done, failure);
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <h1 className="text-[26px] font-bold lg:text-[32px]">Tenant site templates</h1>
        <Link
          href="/ministry/template-library"
          className="flex h-[40px] shrink-0 items-center gap-2 rounded-[8px] bg-brand-blue px-4 text-[13px] font-medium text-white hover:opacity-90"
        >
          <Library className="size-4" />
          Browse template library
        </Link>
      </div>

      {current.failed && (
        <LoadError message="The current website template could not be loaded." onRetry={current.reload} />
      )}

      {resolved && (
        <div className="rounded-[14px] bg-white p-5">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-brand-gray-500 mb-2">
            Current website template
          </p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px]">
            <span className="font-semibold text-[#111]">{resolved.name ?? resolved.code ?? 'Default'}</span>
            <span className="rounded-full bg-[#f2f2f2] px-2 py-0.5 text-[11px]">
              {resolved.templateVersion ?? resolved.schemaVersion ?? resolved.templateType ?? ''}
            </span>
            {resolved.code && (
              <span className="break-all rounded-full bg-[#f2f2f2] px-2 py-0.5 text-[11px] uppercase">{resolved.code}</span>
            )}
            {resolved.system && (
              <span className="rounded-full bg-[#eef1ff] px-2 py-0.5 text-[11px] text-brand-blue">Platform template</span>
            )}
            <div className="ml-auto flex flex-wrap items-center gap-4">
              {activeOwn && (
                <button
                  type="button"
                  onClick={() => setTextTemplate(activeOwn)}
                  className="flex items-center gap-1.5 text-[12px] font-medium text-brand-blue hover:opacity-70"
                >
                  <Type aria-hidden="true" className="size-3.5" /> Edit website text
                </button>
              )}
              <button
                type="button"
                onClick={() => { window.open('/', '_blank'); }}
                className="text-[12px] font-medium text-brand-blue hover:opacity-70"
              >
                Preview active website
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="rounded-[14px] bg-white p-6">
        <div className="mb-4 flex items-center justify-between">
          <p className="text-[14px] font-semibold">Installed templates</p>
          <button
            type="button"
            onClick={reload}
            disabled={templates.loading}
            className="flex items-center gap-1.5 rounded-[6px] border border-[#ddd] px-3 py-1.5 text-[12px] font-medium text-brand-gray-500 hover:bg-[#f5f5f5] disabled:opacity-50"
          >
            <RefreshCw aria-hidden="true" className={cn('size-3.5', templates.loading && 'animate-spin')} />
            Refresh
          </button>
        </div>
        {templates.failed ? (
          <LoadError message="Site templates could not be loaded." onRetry={templates.reload} />
        ) : !templates.data ? (
          <p role="status" className="py-8 text-center text-[13px] text-brand-gray-500">Loading…</p>
        ) : templates.data.length === 0 ? (
          <p className="py-8 text-center text-[13px] text-brand-gray-500">No site templates available.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] border-collapse text-[12px]">
              <thead>
                <tr className="border-b border-[#f2f2f2] text-left text-[11px] font-semibold uppercase tracking-wide text-brand-gray-500">
                  <th className="pb-3 pr-4">Name</th>
                  <th className="pb-3 pr-4">Code</th>
                  <th className="pb-3 pr-4">Status</th>
                  <th className="pb-3 pr-4">Version</th>
                  <th className="pb-3 pr-4">Website use</th>
                  <th className="pb-3">Action</th>
                </tr>
              </thead>
              <tbody>
                {templates.data.map((t) => {
                  const isPublished = isPublishedTemplate(t);
                  const isActive = resolved?.id === t.id;
                  return (
                    <tr key={t.id} className="border-t border-[#f2f2f2]">
                      <td className="py-4 pr-4">
                        <span className="block font-medium text-[#111]">{t.name ?? '—'}</span>
                        {t.description && <span className="block text-[11px] text-brand-gray-500 mt-0.5">{t.description}</span>}
                      </td>
                      <td className="py-4 pr-4 text-[11px] text-brand-gray-500">
                        <span className="block font-mono">{t.code ?? '—'}</span>
                        {t.templateType && <span className="mt-0.5 block">{t.templateType}</span>}
                      </td>
                      <td className="py-4 pr-4">
                        <span className={cn('rounded-full px-2.5 py-1 text-[11px] font-medium', isPublished ? 'bg-[#e7f7ee] text-[#34a853]' : 'bg-[#fff4e5] text-[#ff8d28]')}>
                          {isPublished ? 'PUBLISHED' : 'DRAFT'}
                        </span>
                      </td>
                      <td className="py-4 pr-4 text-brand-gray-500">{t.templateVersion ?? t.schemaVersion ?? '—'}</td>
                      <td className="py-4 pr-4">
                        <span className={cn('text-[12px] font-medium', isActive ? 'text-[#34a853]' : 'text-brand-gray-400')}>
                          {isActive ? 'Active' : 'Not active'}
                        </span>
                      </td>
                      <td className="py-4">
                        <div className="flex flex-wrap items-center gap-2 text-[12px] font-medium">
                          {!t.system && t.id && (
                            <button type="button" onClick={() => setTextTemplate(t)} className="flex items-center gap-1 text-brand-blue hover:opacity-70">
                              <Type className="size-3" /> Edit text
                            </button>
                          )}
                          {!t.system && t.id && (
                            <button type="button" onClick={() => setEditTemplate(t)} className="flex items-center gap-1 text-brand-blue hover:opacity-70">
                              <Pencil className="size-3" /> {needsNewVersion(t) ? 'Create new version' : 'Edit details'}
                            </button>
                          )}
                          <button type="button" onClick={() => setPreviewTemplate(t)} className="text-brand-gray-500 hover:text-brand-blue">
                            Preview
                          </button>
                          <button type="button" onClick={() => setViewContent(t)} className="text-brand-gray-500 hover:text-brand-blue">
                            View content
                          </button>
                          {!isPublished && t.id && (
                            <button type="button" onClick={() => void handlePublish(t.id!, t.checksum)} className="flex items-center gap-1 text-[#34a853] hover:opacity-70">
                              <Globe className="size-3" /> Publish as default
                            </button>
                          )}
                          {!t.system && t.id && isPublished && !isActive && (
                            <button type="button" onClick={() => setPending({ action: 'unpublish', id: t.id! })} className="text-[#ff8d28] hover:opacity-70">
                              Unpublish
                            </button>
                          )}
                          {!t.system && t.id && !isActive && (
                            <button type="button" onClick={() => setPending({ action: 'archive', id: t.id! })} className="text-[#999] hover:text-[#555]">
                              Archive
                            </button>
                          )}
                          {!t.system && t.id && !isActive && (
                            <button type="button" onClick={() => setPending({ action: 'delete', id: t.id! })} aria-label={`Delete ${t.name ?? 'template'}`} className="text-[#eb0000] hover:opacity-70">
                              <Trash2 className="size-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <p className="mt-4 text-[11px] text-brand-gray-400">
          Only the active website template is shown to visitors. Published inactive versions remain available for reuse.
        </p>
      </div>

      {viewContent && <ContentModal template={viewContent} onClose={() => setViewContent(null)} />}
      {previewTemplate && (
        <TemplatePreviewDialog
          name={previewTemplate.name ?? 'Template'}
          audience="church"
          load={loadPreview}
          onClose={() => setPreviewTemplate(null)}
        />
      )}
      {editTemplate && (
        <EditModal
          template={editTemplate}
          newVersion={needsNewVersion(editTemplate) ? newVersionNumber(editTemplate, templates.data ?? []) : undefined}
          onClose={() => setEditTemplate(null)}
          onSaved={reload}
        />
      )}
      {textTemplate?.id && (
        <TemplateTextEditor
          template={{ ...textTemplate, id: textTemplate.id }}
          installed={templates.data ?? []}
          audience="church"
          onSaved={reload}
          onClose={() => setTextTemplate(null)}
        />
      )}
      <ConfirmModal
        open={pending !== null}
        onOpenChange={(open) => { if (!open) setPending(null); }}
        description={pending ? REMOVALS[pending.action].warning : undefined}
        onConfirm={confirmPending}
      />
      {stepUpDialog}
    </div>
  );
}

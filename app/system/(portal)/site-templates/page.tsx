'use client';

import { useState, useEffect, useCallback } from 'react';
import { Plus, X, Globe, Trash2, Eye, Archive, BookOpen, Type, RefreshCw } from 'lucide-react';
import { cn } from '@/lib/utils';
import { ConfirmModal } from '@/components/shared/confirm-modal';
import { JsonFileInput } from '@/components/landing/json-file-input';
import {
  getSystemSiteTemplates,
  getResolvedSystemSiteTemplate,
  createSystemSiteTemplate,
  updateSystemSiteTemplate,
  deleteSystemSiteTemplate,
  publishSystemSiteTemplate,
  unpublishSystemSiteTemplate,
  archiveSystemSiteTemplate,
  getSystemSiteTemplateContent,
} from '@/lib/api/system';
import { toast } from 'sonner';
import * as Dialog from '@radix-ui/react-dialog';
import Link from 'next/link';
import { StepUpMfaDialog, isStepUpChallenge } from '@/components/shared/step-up-mfa-dialog';
import type { StepUpMfaChallengeResponse } from '@/components/shared/step-up-mfa-dialog';
import { UnavailableNotice, isUnavailableError } from '@/components/shared/unavailable-notice';
import { LoadError } from '@/components/shared/load-error';
import { TemplatePreviewDialog } from '@/components/landing/template-preview-dialog';
import { TemplateTextEditor } from '@/components/landing/template-text-editor';
import { needsNewVersion, newVersionNumber, nextTemplateVersion } from '@/lib/template-text';
import { requireSameTemplate, type TemplateFile } from '@/lib/template-content';

type SiteTemplate = Record<string, unknown> & {
  id?: string;
  templateId?: string;
  name?: string;
  code?: string;
  templateType?: string;
  status?: string;
  published?: boolean;
  version?: string;
  templateVersion?: string;
  isDefault?: boolean;
  defaultTemplate?: boolean;
  description?: string;
  publishedAt?: string;
  websiteUse?: string;
  checksum?: string;
};

type ResolvedTemplate = Record<string, unknown> & {
  name?: string;
  code?: string;
  version?: string;
  templateVersion?: string;
};

const TEMPLATE_TYPES = ['WEB', 'MOBILE', 'HYBRID'];
const THEME_MODES = ['LIGHT', 'DARK', 'SYSTEM', 'CUSTOM'];
const SOURCES = ['SYSTEM_DEFAULT', 'SYSTEM_ASSIGNED', 'TENANT_CUSTOMIZED', 'FIGMA_IMPORTED'];
const CONTENT_PLACEHOLDER = '{"designTokens":{"borderRadius":"0.8rem","contentWidth":"72rem"},"applicationShell":{"navigation":[]},"views":{"home":{"hero":{}}},"responsiveRules":{},"metadata":{}}';

/** `newVersionOf` is the version of a new draft made from `initial`; without it `initial` is saved in place. */
function TemplateForm({
  initial,
  newVersion,
  installed,
  onSave,
  onClose,
}: {
  initial?: SiteTemplate;
  newVersion?: string;
  installed: SiteTemplate[];
  onSave: (payload: Record<string, unknown>) => Promise<void>;
  onClose: () => void;
}) {
  const [form, setForm] = useState({
    name: String(initial?.name ?? ''),
    code: String(initial?.code ?? (initial as Record<string, unknown>)?.code ?? ''),
    templateType: String(initial?.templateType ?? ''),
    description: String(initial?.description ?? ''),
    templateVersion: String(newVersion ?? initial?.templateVersion ?? '1.0'),
    schemaVersion: String((initial as Record<string, unknown>)?.schemaVersion ?? '1.0'),
    defaultThemeMode: String((initial as Record<string, unknown>)?.defaultThemeMode ?? 'LIGHT'),
    source: String((initial as Record<string, unknown>)?.source ?? 'SYSTEM_DEFAULT'),
    content: '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const templateId = String(initial?.id ?? initial?.templateId ?? '');
  const [contentState, setContentState] = useState<'loading' | 'ready' | 'failed'>(initial ? 'loading' : 'ready');

  useEffect(() => {
    if (!templateId) return;
    getSystemSiteTemplateContent(templateId)
      .then((content) => {
        setForm((p) => ({ ...p, content: JSON.stringify(content, null, 2) }));
        setContentState('ready');
      })
      .catch(() => setContentState('failed'));
  }, [templateId]);

  const f = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm((p) => ({ ...p, [k]: e.target.value }));

  const fillFrom = (file: TemplateFile) => {
    if (initial) requireSameTemplate(file, initial);
    const fileVersion = file.templateVersion ?? '1.0.0';
    const taken = installed.filter((t) => t.code === file.code).map((t) => String(t.templateVersion ?? ''));
    setForm((p) => ({
      ...p,
      content: file.text,
      name: file.name ?? p.name,
      description: file.description ?? p.description,
      schemaVersion: file.schemaVersion,
      // A saved template keeps its code, type and version.
      ...(initial ? {} : {
        code: file.code,
        templateType: file.templateType,
        templateVersion: taken.includes(fileVersion) ? nextTemplateVersion(fileVersion, taken) : fileVersion,
      }),
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (initial && !form.content.trim()) {
      setError('Content cannot be empty.');
      return;
    }
    setSaving(true);
    let content: unknown = undefined;
    if (form.content.trim()) {
      try { content = JSON.parse(form.content); } catch { setError('Content must be valid JSON.'); setSaving(false); return; }
    }
    const payload: Record<string, unknown> = { ...form, content };
    delete payload['content'];
    if (content !== undefined) payload['content'] = content;
    try {
      await onSave(payload);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save template.');
    } finally {
      setSaving(false);
    }
  };

  const inp = 'h-[42px] rounded-[8px] border border-[#ddd] px-3 text-[13px] outline-none focus:border-brand-blue';
  const sel = `${inp} bg-white`;

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="mt-5 flex flex-col gap-4">
      {error && <p role="alert" className="rounded-[8px] bg-red-50 px-3 py-2 text-[12px] text-red-600">{error}</p>}
      {newVersion && (
        <p className="text-[13px] text-brand-gray-500">
          This is saved as a new draft. The current version does not change until the draft is published.
        </p>
      )}
      <div className="flex flex-col gap-1.5">
        <label className="text-[13px] font-medium">Name *</label>
        <input value={form.name} onChange={f('name')} required className={inp} placeholder="Template name" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <label className="text-[13px] font-medium">Code *</label>
          <input value={form.code} onChange={f('code')} required pattern="[A-Z][A-Z0-9_]*" title="Uppercase letters, digits and underscores only (e.g. DEFAULT_CHURCH)" className={inp} placeholder="e.g. DEFAULT_CHURCH" />
        </div>
        <div className="flex flex-col gap-1.5">
          <label className="text-[13px] font-medium">Template Type *</label>
          <select value={form.templateType} onChange={f('templateType')} required className={sel}>
            <option value="">Select type</option>
            {TEMPLATE_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <label className="text-[13px] font-medium">Theme Mode *</label>
          <select value={form.defaultThemeMode} onChange={f('defaultThemeMode')} required className={sel}>
            {THEME_MODES.map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <label className="text-[13px] font-medium">Source *</label>
          <select value={form.source} onChange={f('source')} required className={sel}>
            {SOURCES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <label className="text-[13px] font-medium">Schema Version *</label>
          <input value={form.schemaVersion} onChange={f('schemaVersion')} required className={inp} placeholder="1.0" />
        </div>
        <div className="flex flex-col gap-1.5">
          <label className="text-[13px] font-medium">Template Version *</label>
          <input value={form.templateVersion} onChange={f('templateVersion')} required className={inp} placeholder="1.0" />
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <label className="text-[13px] font-medium">Description</label>
        <textarea value={form.description} onChange={f('description')} rows={2} className="rounded-[8px] border border-[#ddd] px-3 py-2.5 text-[13px] outline-none focus:border-brand-blue resize-none" />
      </div>
      <div className="flex flex-col gap-1.5">
        <label className="text-[13px] font-medium">Content (JSON)</label>
        {contentState === 'ready' && <JsonFileInput onFile={fillFrom} />}
        <textarea value={form.content} onChange={f('content')} rows={4} disabled={contentState !== 'ready'} className="rounded-[8px] border border-[#ddd] px-3 py-2.5 text-[12px] font-mono outline-none focus:border-brand-blue resize-y disabled:opacity-50" placeholder={contentState === 'loading' ? 'Loading content…' : CONTENT_PLACEHOLDER} />
        {contentState === 'failed' && (
          <p role="alert" className="text-[12px] text-red-600">
            The current content could not be loaded, so this template cannot be saved. Close and try again.
          </p>
        )}
      </div>
      <div className="flex items-center gap-3 pt-1">
        <button type="button" onClick={onClose} className="text-[13px] text-brand-gray-500 hover:opacity-70">Cancel</button>
        <button
          type="submit"
          disabled={saving || contentState !== 'ready' || !form.name || !form.code || !form.templateType}
          className="flex h-[42px] items-center gap-2 rounded-[8px] bg-brand-blue px-5 text-[13px] font-medium text-white disabled:opacity-50"
        >
          {saving ? 'Saving…' : newVersion ? 'Save new draft' : initial ? 'Save Changes' : 'Create Template'}
        </button>
      </div>
    </form>
  );
}

function ContentModal({ template, onClose }: { template: SiteTemplate; onClose: () => void }) {
  const [content, setContent] = useState<Record<string, unknown> | null>(null);
  const tid = String(template.id ?? template.templateId ?? '');

  useEffect(() => {
    if (!tid) return;
    getSystemSiteTemplateContent(tid).then(setContent).catch(() => {});
  }, [tid]);

  return (
    <Dialog.Root open onOpenChange={(v) => { if (!v) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40" />
        <Dialog.Content className="fixed top-1/2 left-1/2 z-50 w-[94%] max-w-[600px] max-h-[80vh] overflow-y-auto -translate-x-1/2 -translate-y-1/2 rounded-[16px] bg-white p-7">
          <div className="flex items-center justify-between mb-5">
            <Dialog.Title className="text-[18px] font-bold">Template Content</Dialog.Title>
            <Dialog.Close className="flex size-8 items-center justify-center rounded-full border border-[#ddd]"><X className="size-4" /></Dialog.Close>
          </div>
          <p className="mb-3 text-[13px] text-brand-gray-500">{String(template.name ?? template.templateType ?? '')}</p>
          {content ? (
            <pre className="rounded-[8px] bg-[#f6f8fc] p-4 text-[11px] overflow-x-auto whitespace-pre-wrap text-[#333]">
              {JSON.stringify(content, null, 2)}
            </pre>
          ) : (
            <p className="py-8 text-center text-[13px] text-brand-gray-500">No content found.</p>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function statusLabel(t: SiteTemplate): 'DRAFT' | 'PUBLISHED' | 'ACTIVE' | 'ARCHIVED' {
  const s = String(t.status ?? '').toUpperCase();
  if (s === 'ARCHIVED') return 'ARCHIVED';
  if (t.isDefault || t.websiteUse === 'ACTIVE' || s === 'ACTIVE' || (t.defaultTemplate && s === 'PUBLISHED')) return 'ACTIVE';
  if (t.published || s === 'PUBLISHED') return 'PUBLISHED';
  return 'DRAFT';
}

export default function SystemSiteTemplatesPage() {
  const [pending, setPending] = useState<{ description: string; run: () => Promise<void> } | null>(null);
  const [templates, setTemplates] = useState<SiteTemplate[]>([]);
  const [listState, setListState] = useState<'loading' | 'ready' | 'unavailable' | 'failed'>('loading');
  const [resolved, setResolved] = useState<ResolvedTemplate | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [editTemplate, setEditTemplate] = useState<SiteTemplate | null>(null);
  const editVersion = editTemplate && needsNewVersion(editTemplate) ? newVersionNumber(editTemplate, templates) : undefined;
  const [textTemplate, setTextTemplate] = useState<SiteTemplate | null>(null);
  const textTemplateId = String(textTemplate?.id ?? textTemplate?.templateId ?? '');
  const [viewContent, setViewContent] = useState<SiteTemplate | null>(null);
  const [previewTemplate, setPreviewTemplate] = useState<SiteTemplate | null>(null);
  const previewId = String(previewTemplate?.id ?? previewTemplate?.templateId ?? '');
  const loadPreview = useCallback(() => getSystemSiteTemplateContent(previewId), [previewId]);
  const [challenge, setChallenge] = useState<StepUpMfaChallengeResponse | null>(null);
  const [pendingSuccessMsg, setPendingSuccessMsg] = useState('');

  const reload = () => {
    getSystemSiteTemplates()
      .then((data) => {
        setTemplates(Array.isArray(data) ? (data as SiteTemplate[]) : []);
        setListState('ready');
      })
      .catch((err: unknown) => {
        setTemplates([]);
        setListState(isUnavailableError(err) ? 'unavailable' : 'failed');
      });
  };

  const loadResolved = () => {
    getResolvedSystemSiteTemplate()
      .then((r) => setResolved(r as ResolvedTemplate))
      .catch(() => setResolved(null));
  };

  useEffect(() => {
    reload();
    loadResolved();
  }, []);

  const refresh = () => {
    setListState('loading');
    reload();
    loadResolved();
  };

  const handleCreate = async (payload: Record<string, unknown>, done = 'Template created.') => {
    const data = await createSystemSiteTemplate(payload);
    if (isStepUpChallenge(data)) {
      setPendingSuccessMsg(done);
      setChallenge(data);
      return;
    }
    toast.success(done);
    reload();
  };

  const handleUpdate = async (id: string, payload: Record<string, unknown>) => {
    const data = await updateSystemSiteTemplate(id, payload);
    if (isStepUpChallenge(data)) {
      setPendingSuccessMsg('Template updated.');
      setChallenge(data);
      return;
    }
    toast.success('Template updated.');
    reload();
  };

  const runAction = async (
    t: SiteTemplate,
    action: (id: string) => Promise<unknown>,
    successMessage: string,
    failureMessage: string,
  ) => {
    const id = String(t.id ?? t.templateId ?? '');
    if (!id) return;
    try {
      const data = await action(id);
      if (isStepUpChallenge(data)) {
        setPendingSuccessMsg(successMessage);
        setChallenge(data);
        return;
      }
      toast.success(successMessage);
      reload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : failureMessage);
    }
  };

  const handleDelete = (t: SiteTemplate) =>
    setPending({
      description: `“${String(t.name ?? 'This template')}” will be deleted. This cannot be undone.`,
      run: () => runAction(t, deleteSystemSiteTemplate, 'Template deleted.', 'Delete failed.'),
    });

  const handlePublish = (t: SiteTemplate) =>
    runAction(t, (id) => publishSystemSiteTemplate(id, t.checksum), 'Template published.', 'Publish failed.');

  const handleArchive = (t: SiteTemplate) =>
    setPending({
      description: `“${String(t.name ?? 'This template')}” will be archived and no longer offered.`,
      run: () => runAction(t, archiveSystemSiteTemplate, 'Template archived.', 'Archive failed.'),
    });

  const handleUnpublish = (t: SiteTemplate) =>
    setPending({
      description: `“${String(t.name ?? 'This template')}” will go back to being a draft.`,
      run: () => runAction(t, unpublishSystemSiteTemplate, 'Template unpublished.', 'Unpublish failed.'),
    });

  const activeTemplate = templates.find((t) => statusLabel(t) === 'ACTIVE');
  const activeVersion = String(
    activeTemplate?.version ?? activeTemplate?.templateVersion ?? resolved?.version ?? resolved?.templateVersion ?? ''
  );
  const activeName = String(activeTemplate?.name ?? resolved?.name ?? '');
  const activeCode = String(activeTemplate?.code ?? activeTemplate?.templateType ?? resolved?.code ?? '');

  return (
    <div className="flex flex-col gap-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-[26px] font-bold lg:text-[32px]">Platform site templates</h1>
          <p className="mt-1 text-[13px] text-brand-gray-500">
            Published template content controls the layout, navigation and styles visitors see.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="flex items-center gap-2 rounded-[8px] bg-brand-blue px-4 py-2 text-[13px] font-medium text-white hover:opacity-90"
        >
          <Plus className="size-4" /> Add template
        </button>
      </div>

      {/* Browse template library */}
      <div className="flex items-center justify-between rounded-[14px] bg-white px-5 py-4">
        <p className="text-[13px] text-brand-gray-500">
          Install a design from the library, then edit and publish your draft here.
        </p>
        <Link
          href="/system/template-library"
          className="flex items-center gap-2 rounded-[8px] border border-[#ddd] px-4 py-2 text-[13px] font-medium hover:bg-[#f6f8fc] transition-colors"
        >
          <BookOpen className="size-4" /> Browse template library
        </Link>
      </div>

      {/* Current website template */}
      {(activeName || resolved) && (
        <div className="rounded-[14px] bg-white p-5">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-brand-gray-500 mb-3">
            Current website template
          </p>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div>
                <p className="text-[15px] font-semibold">{activeName || '—'}</p>
                <div className="mt-0.5 flex flex-wrap items-center gap-2">
                  {activeVersion && (
                    <span className="text-[12px] text-brand-gray-500">Version {activeVersion}</span>
                  )}
                  {activeCode && (
                    <span className="min-w-0 break-all text-[12px] text-brand-gray-500">· {activeCode}</span>
                  )}
                  <span className="rounded-full bg-[#e7f7ee] px-2.5 py-0.5 text-[11px] font-medium text-[#34a853]">
                    Platform template
                  </span>
                </div>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              {activeTemplate && (
                <button
                  type="button"
                  onClick={() => setTextTemplate(activeTemplate)}
                  className="flex items-center gap-2 rounded-[8px] bg-brand-blue px-4 py-2 text-[13px] font-medium text-white hover:opacity-90"
                >
                  <Type aria-hidden="true" className="size-4" /> Edit website text
                </button>
              )}
              <a
                href="/"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 rounded-[8px] border border-[#ddd] px-4 py-2 text-[13px] font-medium hover:bg-[#f6f8fc] transition-colors"
              >
                <Eye className="size-4" /> Preview active website
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Installed templates table */}
      <div className="rounded-[14px] bg-white p-6">
        <div className="mb-4 flex items-center justify-between gap-3">
          <p className="text-[13px] font-semibold text-[#333]">Installed templates</p>
          <button
            type="button"
            onClick={refresh}
            disabled={listState === 'loading'}
            className="flex items-center gap-1.5 rounded-[6px] border border-[#ddd] px-3 py-1.5 text-[12px] font-medium text-brand-gray-500 hover:bg-[#f5f5f5] disabled:opacity-50"
          >
            <RefreshCw aria-hidden="true" className="size-3.5" /> Refresh
          </button>
        </div>
        {listState === 'loading' ? (
          <p className="py-8 text-center text-[13px] text-brand-gray-500">Loading…</p>
        ) : listState === 'unavailable' ? (
          <UnavailableNotice title="Site templates are not available">
            Your account cannot view site templates on this server.
          </UnavailableNotice>
        ) : listState === 'failed' ? (
          <LoadError message="Site templates could not be loaded." onRetry={refresh} />
        ) : templates.length === 0 ? (
          <p className="py-8 text-center text-[13px] text-brand-gray-500">No site templates configured.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] border-collapse text-[12px]">
              <thead>
                <tr className="border-b border-[#f2f2f2] text-left text-[11px] font-semibold uppercase tracking-wide text-[#999]">
                  {['Name', 'Code', 'Status', 'Version', 'Website Use', 'Action'].map((h) => (
                    <th key={h} className="pb-3 pr-4">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {templates.map((t, i) => {
                  const id = String(t.id ?? t.templateId ?? i);
                  const st = statusLabel(t);
                  const isActive = st === 'ACTIVE';
                  const isPublished = st === 'PUBLISHED';

                  return (
                    <tr key={id} className="border-t border-[#f2f2f2]">
                      <td className="py-4 pr-4">
                        <div>
                          <p className="font-medium">{String(t.name ?? '—')}</p>
                          {t.description && (
                            <p className="mt-0.5 text-[11px] text-brand-gray-500">{t.description}</p>
                          )}
                          {isActive && (
                            <p className="text-[11px] text-brand-gray-500 mt-0.5">Default template · protected</p>
                          )}
                        </div>
                      </td>
                      <td className="py-4 pr-4">
                        <span className="font-mono text-[11px] text-brand-gray-500">
                          {String(t.code ?? '—')}
                        </span>
                        {t.templateType && <span className="mt-0.5 block text-[11px] text-brand-gray-500">{t.templateType}</span>}
                      </td>
                      <td className="py-4 pr-4">
                        <span className={cn(
                          'rounded-full px-2.5 py-1 text-[11px] font-medium',
                          isActive
                            ? 'bg-[#e7f7ee] text-[#34a853]'
                            : isPublished
                            ? 'bg-[#f5f5f5] text-[#555]'
                            : 'bg-[#fff4e5] text-[#ff8d28]'
                        )}>
                          {isActive ? 'Active website' : isPublished ? 'Published · inactive' : st === 'ARCHIVED' ? 'Archived' : 'Draft'}
                        </span>
                      </td>
                      <td className="py-4 pr-4 text-[12px] text-brand-gray-500">
                        {String(t.version ?? t.templateVersion ?? '—')}
                      </td>
                      <td className="py-4 pr-4 text-[12px] text-[#666]">
                        {isActive ? 'Active website' : isPublished ? 'Published · inactive' : 'Not active'}
                      </td>
                      <td className="py-4">
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] font-medium">
                          <button
                            type="button"
                            onClick={() => setTextTemplate(t)}
                            className="flex items-center gap-1 text-brand-blue hover:opacity-70"
                          >
                            <Type className="size-3" /> Edit text
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditTemplate(t)}
                            className="text-brand-blue hover:opacity-70"
                          >
                            {needsNewVersion(t) ? 'Create new version' : 'Edit details'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setPreviewTemplate(t)}
                            className="text-brand-gray-500 hover:text-brand-blue"
                          >
                            Preview
                          </button>
                          <button
                            type="button"
                            onClick={() => setViewContent(t)}
                            className="text-brand-gray-500 hover:text-brand-blue"
                          >
                            View content
                          </button>

                          {/* Status-dependent actions */}
                          {!isActive && st !== 'ARCHIVED' && (
                            <button
                              type="button"
                              onClick={() => void handlePublish(t)}
                              className="flex items-center gap-1 text-[#34a853] hover:opacity-70"
                            >
                              <Globe className="size-3" /> Publish as default
                            </button>
                          )}
                          {isPublished && (
                            <button
                              type="button"
                              onClick={() => handleUnpublish(t)}
                              className="flex items-center gap-1 text-[#ff8d28] hover:opacity-70"
                            >
                              <Eye className="size-3" /> Unpublish
                            </button>
                          )}
                          {isActive && (
                            <button
                              type="button"
                              disabled
                              className="flex items-center gap-1 text-[#ccc] cursor-not-allowed"
                            >
                              <Eye className="size-3" /> Unpublish
                            </button>
                          )}

                          {!isActive && st !== 'ARCHIVED' && (
                            <button
                              type="button"
                              onClick={() => handleArchive(t)}
                              className="flex items-center gap-1 text-brand-gray-500 hover:opacity-70"
                            >
                              <Archive className="size-3" /> Archive
                            </button>
                          )}

                          {!isActive && (
                            <button
                              type="button"
                              onClick={() => handleDelete(t)}
                              className="flex items-center gap-1 text-[#eb0000] hover:opacity-70"
                            >
                              <Trash2 className="size-3.5" /> Delete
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
      </div>

      <ConfirmModal
        open={pending !== null}
        onOpenChange={(open) => { if (!open) setPending(null); }}
        description={pending?.description}
        onConfirm={() => {
          const run = pending?.run;
          setPending(null);
          void run?.();
        }}
      />

      {/* Create Modal */}
      <Dialog.Root open={createOpen} onOpenChange={setCreateOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40" />
          <Dialog.Content className="fixed top-1/2 left-1/2 z-50 w-[94%] max-w-[500px] max-h-[90vh] overflow-y-auto -translate-x-1/2 -translate-y-1/2 rounded-[16px] bg-white p-7">
            <div className="flex items-center justify-between">
              <Dialog.Title className="text-[18px] font-bold">Add Template</Dialog.Title>
              <Dialog.Close className="flex size-8 items-center justify-center rounded-full border border-[#ddd]"><X className="size-4" /></Dialog.Close>
            </div>
            <TemplateForm installed={templates} onSave={handleCreate} onClose={() => setCreateOpen(false)} />
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {/* Edit Modal */}
      <Dialog.Root open={!!editTemplate} onOpenChange={(v) => { if (!v) setEditTemplate(null); }}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40" />
          <Dialog.Content className="fixed top-1/2 left-1/2 z-50 w-[94%] max-w-[500px] max-h-[90vh] overflow-y-auto -translate-x-1/2 -translate-y-1/2 rounded-[16px] bg-white p-7">
            <div className="flex items-center justify-between">
              <Dialog.Title className="text-[18px] font-bold">{editVersion ? 'Create new version' : 'Edit Template'}</Dialog.Title>
              <Dialog.Close className="flex size-8 items-center justify-center rounded-full border border-[#ddd]"><X className="size-4" /></Dialog.Close>
            </div>
            {editTemplate && (
              <TemplateForm
                initial={editTemplate}
                newVersion={editVersion}
                installed={templates}
                onSave={(payload) =>
                  editVersion
                    ? handleCreate(payload, 'New draft version saved.')
                    : handleUpdate(String(editTemplate.id ?? editTemplate.templateId ?? ''), payload)
                }
                onClose={() => setEditTemplate(null)}
              />
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {viewContent && <ContentModal template={viewContent} onClose={() => setViewContent(null)} />}
      {textTemplate && textTemplateId && (
        <TemplateTextEditor
          template={{ ...textTemplate, id: textTemplateId }}
          installed={templates}
          audience="platform"
          onSaved={reload}
          onClose={() => setTextTemplate(null)}
        />
      )}
      {previewTemplate && (
        <TemplatePreviewDialog
          name={String(previewTemplate.name ?? 'Template')}
          audience="platform"
          load={loadPreview}
          onClose={() => setPreviewTemplate(null)}
        />
      )}

      {challenge && (
        <StepUpMfaDialog
          challenge={challenge}
          onSuccess={() => {
            toast.success(pendingSuccessMsg || 'Action confirmed.');
            setChallenge(null);
            setPendingSuccessMsg('');
            reload();
          }}
          onClose={() => {
            setChallenge(null);
            setPendingSuccessMsg('');
          }}
        />
      )}
    </div>
  );
}

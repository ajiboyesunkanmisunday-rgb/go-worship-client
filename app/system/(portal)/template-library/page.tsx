'use client';

import { useState, useCallback } from 'react';
import { Search, Upload, X, Eye, Trash2, ChevronDown, BookOpen, Braces } from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/lib/utils';
import {
  getTemplateCatalog,
  installSystemTemplateLibraryItem,
  removeSystemTemplateLibraryItem,
  uploadSystemTemplateLibraryItem,
  type TemplateLibraryItem,
} from '@/lib/api/system';
import { toast } from 'sonner';
import * as Dialog from '@radix-ui/react-dialog';
import {
  StepUpMfaDialog,
  isStepUpChallenge,
  type StepUpMfaChallengeResponse,
} from '@/components/shared/step-up-mfa-dialog';
import { ConfirmModal } from '@/components/shared/confirm-modal';
import { UnavailableNotice, isUnavailableError } from '@/components/shared/unavailable-notice';
import { LoadError } from '@/components/shared/load-error';
import { TemplateThumbnail } from '@/components/landing/template-thumbnail';
import { parseTemplateContent } from '@/lib/template-content';
import { TemplatePreviewDialog } from '@/components/landing/template-preview-dialog';
import { JsonFileInput } from '@/components/landing/json-file-input';
import { TemplateSiteViewer } from '@/components/landing/template-site-viewer';
import { NewDesignBadge, TemplateDesignDetails } from '@/components/landing/template-design-details';
import { useLoad } from '@/lib/api/use-load';
import { browseCatalog, catalogCollections, CATALOG_SORTS, libraryCopyJson } from '@/lib/template-catalog';

function TemplateCard({
  item,
  onRemove,
  onPreview,
}: {
  item: TemplateLibraryItem;
  onRemove: (item: TemplateLibraryItem) => void;
  onPreview: (item: TemplateLibraryItem) => void;
}) {
  return (
    <div className="flex flex-col rounded-[12px] border border-[#EDEDED] bg-white overflow-hidden">
      <div
        className="relative h-[160px] bg-[#f0f4f8] flex items-center justify-center cursor-pointer group"
        onClick={() => onPreview(item)}
      >
        <NewDesignBadge addedAt={item.createdAt} />
        {item.previewImageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={item.previewImageUrl}
            alt={String(item.name ?? '')}
            className="w-full h-full object-cover"
          />
        ) : item.content ? (
          <TemplateThumbnail content={item.content} name={String(item.name ?? '')} audience="platform" className="h-full" />
        ) : (
          <div className="flex flex-col items-center gap-2 text-[#9AA4B2]">
            <BookOpen className="size-10" />
            <span className="text-[12px]">No preview</span>
          </div>
        )}
        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
          <div className="flex items-center gap-1 rounded-full bg-white/90 px-3 py-1.5 text-[12px] font-medium text-brand-navy">
            <Eye className="size-3.5" /> Preview
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-2.5 p-4">
        <div className="flex items-start justify-between gap-2">
          <p className="text-[14px] font-semibold leading-tight">{String(item.name ?? 'Untitled')}</p>
          {item.version && (
            <span className="shrink-0 rounded-full bg-brand-blue/10 px-2 py-0.5 text-[10px] font-medium text-brand-navy">
              v{item.version}
            </span>
          )}
        </div>

        {item.description && (
          <p className="text-[12px] text-[#666] line-clamp-2 leading-relaxed">
            {item.description}
          </p>
        )}

        {item.features && item.features.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {item.features.slice(0, 3).map((f) => (
              <span key={f} className="rounded-full bg-[#f6f8fc] px-2 py-0.5 text-[10px] text-[#555]">
                {f}
              </span>
            ))}
          </div>
        )}

        <TemplateDesignDetails design={item} />

        <div className="flex items-center gap-2 pt-1">
          <button
            type="button"
            onClick={() => onPreview(item)}
            className="flex flex-1 items-center justify-center gap-1.5 h-[34px] rounded-[6px] bg-brand-navy text-[12px] font-medium text-white hover:opacity-90"
          >
            <Eye className="size-3.5" /> Preview &amp; install
          </button>
          <button
            type="button"
            onClick={() => onRemove(item)}
            className="flex size-[34px] shrink-0 items-center justify-center rounded-[6px] border border-[#EDEDED] text-[#eb0000] hover:bg-[#fff5f5]"
            title="Remove from library"
          >
            <Trash2 className="size-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}

type Audience = 'TENANT' | 'SYSTEM_OWNER';

/** `source` is a library design to edit and save as a new one. */
function UploadModal({ source, onClose, onUploaded }: { source?: TemplateLibraryItem; onClose: () => void; onUploaded: (response: unknown) => void }) {
  const [form, setForm] = useState(() => ({
    name: source?.name ?? '',
    description: source?.description ?? '',
    templateJson: source ? libraryCopyJson(source) : '',
  }));
  const [audience, setAudience] = useState<Audience>(source?.providerType === 'system' ? 'SYSTEM_OWNER' : 'TENANT');
  const [saving, setSaving] = useState(false);
  const [preview, setPreview] = useState<Record<string, unknown> | null>(null);
  const loadPreview = useCallback(async () => preview, [preview]);

  const showPreview = () => {
    try {
      setPreview(parseTemplateContent(form.templateJson));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'The template could not be previewed.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const content = parseTemplateContent(form.templateJson);
      const response = await uploadSystemTemplateLibraryItem({ name: form.name, description: form.description, content, audience });
      onUploaded(response);
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog.Root open onOpenChange={(v) => { if (!v) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40" />
        <Dialog.Content className="fixed top-1/2 left-1/2 z-50 w-[94%] max-w-[520px] max-h-[90vh] overflow-y-auto -translate-x-1/2 -translate-y-1/2 rounded-[16px] bg-white p-7">
          <div className="flex items-center justify-between mb-5">
            <Dialog.Title className="text-[18px] font-bold">{source ? 'Edit a copy of this design' : 'Upload template'}</Dialog.Title>
            <Dialog.Close className="flex size-8 items-center justify-center rounded-full border border-[#ddd]">
              <X className="size-4" />
            </Dialog.Close>
          </div>
          {source && (
            <p className="mb-4 text-[13px] text-[#666]">
              Saving adds a new design to the shared library. The original is not changed.
            </p>
          )}
          <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-[13px] font-medium">Template name *</label>
              <input
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                required
                maxLength={120}
                className="h-10 rounded-[8px] border border-[#ddd] px-3 text-[13px] outline-none focus:border-brand-navy"
                placeholder="e.g. Modern Church Landing"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-[13px] font-medium">Description</label>
              <textarea
                value={form.description}
                onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                rows={2}
                maxLength={500}
                className="rounded-[8px] border border-[#ddd] px-3 py-2.5 text-[13px] outline-none focus:border-brand-navy resize-none"
              />
            </div>
            <label className="flex flex-col gap-1.5">
              <span className="text-[13px] font-medium">Suitable for</span>
              <select
                value={audience}
                onChange={(e) => setAudience(e.target.value as Audience)}
                className="h-10 rounded-[8px] border border-[#ddd] bg-white px-3 text-[13px]"
              >
                <option value="TENANT">Churches and the platform</option>
                <option value="SYSTEM_OWNER">The platform only</option>
              </select>
            </label>
            <div className="flex flex-col gap-1.5">
              <label className="text-[13px] font-medium">Template JSON *</label>
              <JsonFileInput
                onFile={(file) => {
                  if (file.templateType !== 'WEB') throw new Error('The shared library takes website (WEB) templates only.');
                  setForm((p) => ({
                    name: file.name ?? p.name,
                    description: file.description ?? p.description,
                    templateJson: file.text,
                  }));
                  setAudience(file.audience ?? 'TENANT');
                }}
              />
              <textarea
                required
                value={form.templateJson}
                onChange={(e) => setForm((p) => ({ ...p, templateJson: e.target.value }))}
                rows={6}
                className="rounded-[8px] border border-[#ddd] px-3 py-2.5 text-[12px] font-mono outline-none focus:border-brand-navy resize-none"
                placeholder='{"designTokens": {…}, "applicationShell": {…}, "views": {…}}'
              />
            </div>
            <div className="flex items-center gap-3 pt-1">
              <button type="button" onClick={onClose} className="text-[13px] text-[#666] hover:opacity-70">Cancel</button>
              <button
                type="button"
                onClick={showPreview}
                disabled={!form.templateJson.trim()}
                className="h-10 rounded-[8px] border border-[#ddd] px-4 text-[13px] font-medium disabled:opacity-50"
              >
                Preview
              </button>
              <button
                type="submit"
                disabled={saving || !form.name || !form.templateJson.trim()}
                className="flex h-10 items-center gap-2 rounded-[8px] bg-brand-navy px-5 text-[13px] font-medium text-white disabled:opacity-50"
              >
                {source
                  ? saving ? 'Saving…' : 'Save to library'
                  : saving ? 'Uploading…' : 'Upload template'}
              </button>
            </div>
          </form>
          {preview && (
            <TemplatePreviewDialog
              name={form.name || 'New template'}
              audience={audience === 'SYSTEM_OWNER' ? 'platform' : 'church'}
              load={loadPreview}
              onClose={() => setPreview(null)}
            />
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function PreviewModal({ item, onInstall, onEdit, onClose }: {
  item: TemplateLibraryItem;
  onInstall: (item: TemplateLibraryItem) => Promise<void>;
  onEdit: (item: TemplateLibraryItem) => void;
  onClose: () => void;
}) {
  const [installing, setInstalling] = useState(false);

  const handleInstall = async () => {
    setInstalling(true);
    try {
      await onInstall(item);
      onClose();
    } finally {
      setInstalling(false);
    }
  };

  return (
    <Dialog.Root open onOpenChange={(v) => { if (!v) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40" />
        <Dialog.Content className="fixed top-1/2 left-1/2 z-50 flex h-[92dvh] w-[96%] max-w-[1100px] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-[16px] bg-white">
          <div className="flex items-start justify-between gap-3 border-b border-[#eee] p-5">
            <div>
              <Dialog.Title className="text-[20px] font-bold">{String(item.name ?? 'Template')}</Dialog.Title>
              {item.description && <p className="mt-1 text-[13px] text-[#666]">{item.description}</p>}
            </div>
            <Dialog.Close className="flex size-8 shrink-0 items-center justify-center rounded-full border border-[#ddd]">
              <X className="size-4" />
            </Dialog.Close>
          </div>

          {item.content ? (
            <TemplateSiteViewer name={String(item.name ?? 'Template')} content={item.content} audience="platform" />
          ) : (
            <p className="flex-1 p-5 text-[13px] text-[#666]">This template has no content to install.</p>
          )}

          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-[#eee] px-5 py-4">
            {item.content && (
              <button
                type="button"
                onClick={() => onEdit(item)}
                className="mr-auto flex h-10 items-center gap-2 rounded-[8px] border border-[#ddd] px-4 text-[13px] font-medium"
              >
                <Braces aria-hidden="true" className="size-4" /> View or edit JSON
              </button>
            )}
            <button type="button" onClick={onClose} className="text-[13px] text-[#666] hover:opacity-70">Close</button>
            <button
              type="button"
              disabled={installing || !item.content}
              onClick={() => void handleInstall()}
              className="flex h-10 items-center gap-2 rounded-[8px] bg-brand-navy px-5 text-[13px] font-medium text-white disabled:opacity-50"
            >
              {installing ? 'Installing…' : 'Install template'}
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/** The catalog, or `unavailable` when this server does not offer it to the account. */
async function loadLibrary(): Promise<{ entries: TemplateLibraryItem[]; unavailable: boolean }> {
  try {
    return { entries: await getTemplateCatalog(), unavailable: false };
  } catch (err) {
    if (!isUnavailableError(err)) throw err;
    return { entries: [], unavailable: true };
  }
}

/** One kind of template, set apart from the others by its own header band so it is clear while scrolling. */
function TemplateGroup({
  title,
  note,
  count,
  tone,
  children,
}: {
  title: string;
  note: string;
  count: number;
  tone: 'platform' | 'church';
  children: React.ReactNode;
}) {
  const platform = tone === 'platform';
  return (
    <section aria-label={title} className="overflow-hidden rounded-[16px] border border-[#e1e5ee] bg-white">
      <header
        className={cn(
          'flex flex-wrap items-center justify-between gap-2 px-5 py-4',
          platform ? 'bg-brand-blue text-white' : 'border-b border-[#e1e5ee] bg-[#eef1f6] text-brand-blue'
        )}
      >
        <div>
          <h2 className="text-[22px] font-bold leading-tight">{title}</h2>
          <p className={cn('mt-0.5 text-[13px]', platform ? 'text-white/80' : 'text-brand-gray-500')}>{note}</p>
        </div>
        <span
          className={cn(
            'rounded-full px-3 py-1 text-[13px] font-semibold',
            platform ? 'bg-white/20 text-white' : 'bg-white text-brand-blue'
          )}
        >
          {count} {count === 1 ? 'design' : 'designs'}
        </span>
      </header>
      <div className="grid grid-cols-1 gap-5 p-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{children}</div>
    </section>
  );
}

export default function SystemTemplateLibraryPage() {
  const library = useLoad(loadLibrary);
  const [search, setSearch] = useState('');
  const [collection, setCollection] = useState('all');
  const [sort, setSort] = useState('newest');
  const [upload, setUpload] = useState<{ source?: TemplateLibraryItem } | null>(null);
  const [previewItem, setPreviewItem] = useState<TemplateLibraryItem | null>(null);

  const [removing, setRemoving] = useState<TemplateLibraryItem | null>(null);
  const [pending, setPending] = useState<{ challenge: StepUpMfaChallengeResponse; message: string } | null>(null);

  const entries = library.data?.entries ?? [];
  const items = browseCatalog(entries, { search, collection, sort });
  const reload = library.reload;

  const finish = (response: unknown, message: string) => {
    if (isStepUpChallenge(response)) {
      setPending({ challenge: response, message });
      return;
    }
    toast.success(message);
    reload();
  };

  const handleInstall = async (item: TemplateLibraryItem) => {
    try {
      finish(await installSystemTemplateLibraryItem(item), 'Template installed.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Install failed.');
    }
  };

  const handleRemove = async (item: TemplateLibraryItem) => {
    const id = String(item.id ?? item.templateId ?? '');
    if (!id) return;
    try {
      finish(await removeSystemTemplateLibraryItem(id), 'Template removed from library.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Remove failed.');
    }
  };

  const systemOwnerTemplates = items.filter((t) => t.providerType === 'system');
  const churchTemplates = items.filter((t) => t.providerType !== 'system');

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col gap-1">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-[26px] font-bold lg:text-[32px]">Template library</h1>
            <p className="mt-1 text-[14px] text-[#666]">
              Explore reusable designs. Preview first, install a draft, then make it your own.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/system/site-templates"
              className="flex h-[38px] items-center gap-2 rounded-[8px] border border-[#EDEDED] bg-white px-4 text-[13px] font-medium text-[#333] hover:bg-[#f6f8fc]"
            >
              Installed templates
            </Link>
            <button
              type="button"
              onClick={() => setUpload({})}
              className="flex h-[38px] items-center gap-2 rounded-[8px] bg-brand-navy px-4 text-[13px] font-medium text-white hover:opacity-90"
            >
              <Upload className="size-3.5" /> Upload or paste template
            </button>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-[340px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-[#9AA4B2]" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or style…"
            className="h-[40px] w-full rounded-[8px] border border-[#EDEDED] bg-white pl-9 pr-3 text-[13px] outline-none focus:border-brand-navy"
          />
        </div>

        <div className="relative">
          <select
            aria-label="Collection"
            value={collection}
            onChange={(e) => setCollection(e.target.value)}
            className="h-[40px] appearance-none rounded-[8px] border border-[#EDEDED] bg-white pl-3 pr-8 text-[13px] outline-none focus:border-brand-navy cursor-pointer"
          >
            <option value="all">All collections</option>
            {catalogCollections(entries).map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 size-4 text-[#9AA4B2]" />
        </div>

        <div className="relative">
          <select
            aria-label="Sort designs"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="h-[40px] appearance-none rounded-[8px] border border-[#EDEDED] bg-white pl-3 pr-8 text-[13px] outline-none focus:border-brand-navy cursor-pointer"
          >
            {CATALOG_SORTS.map((s) => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 size-4 text-[#9AA4B2]" />
        </div>

        {items.length > 0 && (
          <p className="ml-auto text-[13px] text-[#666]">
            {items.length} design{items.length !== 1 ? 's' : ''} · Platform &amp; church collections
          </p>
        )}
      </div>

      {library.failed ? (
        <LoadError message="The template library could not be loaded." onRetry={reload} />
      ) : !library.data ? (
        <div role="status" className="py-16 text-center text-[13px] text-[#9AA4B2]">Loading template library…</div>
      ) : library.data.unavailable ? (
        <UnavailableNotice title="Template library is not available">
          Your account cannot view the template library on this server.
        </UnavailableNotice>
      ) : items.length === 0 ? (
        <div className="rounded-[14px] bg-white border border-[#EDEDED] py-16 text-center">
          <BookOpen className="mx-auto mb-3 size-10 text-[#9AA4B2]" />
          <p className="text-[14px] font-medium text-[#333]">No templates found</p>
          <p className="mt-1 text-[13px] text-[#666]">Try adjusting your search or filters, or upload a new template.</p>
        </div>
      ) : (
        <>
          {systemOwnerTemplates.length > 0 && (
            <TemplateGroup
              title="System owner templates"
              note="Designs suited to the system owner's website."
              count={systemOwnerTemplates.length}
              tone="platform"
            >
              {systemOwnerTemplates.map((item) => (
                <TemplateCard
                  key={String(item.id ?? item.templateId ?? item.name)}
                  item={item}
                  onRemove={setRemoving}
                  onPreview={setPreviewItem}
                />
              ))}
            </TemplateGroup>
          )}

          {churchTemplates.length > 0 && (
            <TemplateGroup
              title="Church & community templates"
              note="Designs suited to church and community websites."
              count={churchTemplates.length}
              tone="church"
            >
              {churchTemplates.map((item) => (
                <TemplateCard
                  key={String(item.id ?? item.templateId ?? item.name)}
                  item={item}
                  onRemove={setRemoving}
                  onPreview={setPreviewItem}
                />
              ))}
            </TemplateGroup>
          )}
        </>
      )}

      {upload && (
        <UploadModal
          source={upload.source}
          onClose={() => setUpload(null)}
          onUploaded={(response) => finish(response, 'Template uploaded.')}
        />
      )}

      {previewItem && (
        <PreviewModal
          item={previewItem}
          onInstall={handleInstall}
          onEdit={(item) => {
            setPreviewItem(null);
            setUpload({ source: item });
          }}
          onClose={() => setPreviewItem(null)}
        />
      )}

      <ConfirmModal
        open={!!removing}
        onOpenChange={(open) => { if (!open) setRemoving(null); }}
        onConfirm={() => {
          if (removing) void handleRemove(removing);
          setRemoving(null);
        }}
      />

      {pending && (
        <StepUpMfaDialog
          challenge={pending.challenge}
          onSuccess={() => {
            toast.success(pending.message);
            setPending(null);
            reload();
          }}
          onClose={() => setPending(null)}
        />
      )}
    </div>
  );
}

'use client';

import { useCallback, useEffect, useState } from 'react';
import { ChevronDown, ChevronRight, Eye, Library, Monitor, Smartphone, Tablet, X } from 'lucide-react';
import { getTemplateCatalog, type TemplateLibraryItem } from '@/lib/api/system';
import { installSiteTemplate, type SiteTemplateContent } from '@/lib/api/tenant';
import { useStepUp } from '@/components/ministry/use-step-up';
import { LoadError } from '@/components/shared/load-error';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import * as Dialog from '@radix-ui/react-dialog';
import Link from 'next/link';
import { TemplateThumbnail } from '@/components/landing/template-thumbnail';

const SORT_OPTIONS = [
  { value: 'newest', label: 'Sort designs' },
  { value: 'name_asc', label: 'Name A–Z' },
  { value: 'name_desc', label: 'Name Z–A' },
];

const VIEWPORT_OPTIONS = [
  { value: 'desktop', label: 'Desktop', icon: Monitor },
  { value: 'tablet', label: 'Tablet', icon: Tablet },
  { value: 'mobile', label: 'Mobile', icon: Smartphone },
];

const VIEWPORT_WIDTHS: Record<string, number> = {
  desktop: 1280,
  tablet: 768,
  mobile: 390,
};

function DesignDetailsPanel({ tpl }: { tpl: TemplateLibraryItem }) {
  const [open, setOpen] = useState(false);
  const schemaVersion = String(tpl.content?.schemaVersion ?? '');

  return (
    <div className="border-t border-[#f0f0f0] pt-2.5">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between text-[12px] font-medium text-brand-blue"
      >
        Design details
        {open ? <ChevronDown className="size-3.5" /> : <ChevronRight className="size-3.5" />}
      </button>
      {open && (
        <div className="mt-2.5 flex flex-col gap-1.5 text-[11px] text-brand-gray-500">
          {tpl.version && (
            <div className="flex items-center justify-between">
              <span>Version</span>
              <span className="font-medium text-[#333]">{tpl.version}</span>
            </div>
          )}
          {schemaVersion && (
            <div className="flex items-center justify-between">
              <span>Schema</span>
              <span className="font-medium text-[#333]">{schemaVersion}</span>
            </div>
          )}
          <div className="flex items-center justify-between">
            <span>Platform</span>
            <span className="font-medium text-[#333]">Go Worship</span>
          </div>
          {tpl.createdAt && (
            <div className="flex items-center justify-between">
              <span>Added</span>
              <span className="font-medium text-[#333]">
                {new Date(tpl.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function TemplateCard({ tpl, onPreview }: { tpl: TemplateLibraryItem; onPreview: (t: TemplateLibraryItem) => void }) {
  const collectionVersion = [tpl.collection, tpl.version].filter(Boolean).join(' / ');

  return (
    <div className="flex flex-col overflow-hidden rounded-[14px] border border-[#f0f0f0] bg-white">
      <div
        className="relative h-[150px] cursor-pointer bg-brand-blue/5"
        onClick={() => onPreview(tpl)}
      >
        {tpl.previewImageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={tpl.previewImageUrl}
            alt={tpl.name ?? 'Template preview'}
            className="h-full w-full object-cover"
          />
        ) : tpl.content ? (
          <TemplateThumbnail content={tpl.content} name={tpl.name ?? ''} audience="church" className="h-full" />
        ) : (
          <div className="flex h-full items-center justify-center">
            <Library className="size-10 text-brand-gray-300" />
          </div>
        )}
        <div className="absolute inset-0 flex items-center justify-center bg-black/0 opacity-0 transition-all group-hover:bg-black/10 group-hover:opacity-100" />
      </div>

      <div className="flex flex-1 flex-col gap-2.5 p-4">
        {collectionVersion && (
          <p className="text-[11px] font-medium text-brand-gray-400 uppercase tracking-wide">
            {collectionVersion}
          </p>
        )}

        <p className="text-[14px] font-semibold leading-snug text-[#1a1a1a]">
          {tpl.name || tpl.id}
        </p>

        {tpl.description && (
          <p className="line-clamp-2 text-[12px] leading-relaxed text-brand-gray-500">
            {tpl.description}
          </p>
        )}

        <div className="mt-auto flex items-center justify-between pt-1 text-[11px] text-brand-gray-400">
          {tpl.version && <span>v{tpl.version}</span>}
          <span className="ml-auto">Go Worship</span>
        </div>

        <DesignDetailsPanel tpl={tpl} />

        <button
          type="button"
          onClick={() => onPreview(tpl)}
          className="mt-1 flex h-[36px] w-full items-center justify-center gap-1.5 rounded-[8px] bg-brand-blue text-[12px] font-semibold text-white hover:opacity-90"
        >
          <Eye className="size-3.5" />
          Preview &amp; install
        </button>
      </div>
    </div>
  );
}

function PreviewModal({ tpl, onClose }: { tpl: TemplateLibraryItem; onClose: () => void }) {
  const { runWithStepUp, stepUpDialog } = useStepUp();
  const [viewport, setViewport] = useState('desktop');
  const [installing, setInstalling] = useState(false);
  const collectionVersion = [tpl.collection, tpl.version].filter(Boolean).join(' / ');
  const previewWidth = VIEWPORT_WIDTHS[viewport] ?? 1280;

  const handleInstall = async () => {
    const content = tpl.content as SiteTemplateContent | undefined;
    if (!content) return;
    setInstalling(true);
    try {
      await runWithStepUp(
        () => installSiteTemplate(
          { code: tpl.id, name: tpl.name, description: tpl.description, templateType: 'WEB', templateVersion: tpl.version },
          content
        ),
        () => {
          toast.success('A draft has been created from this template.');
          onClose();
        }
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not install the template.');
    } finally {
      setInstalling(false);
    }
  };

  return (
    <Dialog.Root open onOpenChange={(v) => { if (!v) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 flex w-[96%] max-w-[900px] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-[16px] bg-white" style={{ maxHeight: '90vh' }}>
          {/* Header */}
          <div className="flex items-start justify-between gap-4 border-b border-[#f0f0f0] p-5">
            <div className="flex flex-col gap-1">
              {collectionVersion && (
                <p className="text-[11px] font-medium uppercase tracking-wide text-brand-gray-400">
                  {collectionVersion}
                </p>
              )}
              <Dialog.Title className="text-[18px] font-bold leading-tight">
                {tpl.name ?? 'Template'}
              </Dialog.Title>
              {tpl.description && (
                <p className="mt-0.5 text-[13px] text-brand-gray-500">{tpl.description}</p>
              )}
            </div>
            <Dialog.Close className="flex size-8 shrink-0 items-center justify-center rounded-full border border-[#ddd] text-brand-gray-400 hover:text-[#333]">
              <X className="size-4" />
            </Dialog.Close>
          </div>

          {/* Viewport controls */}
          <div className="flex items-center gap-2 border-b border-[#f0f0f0] px-5 py-2.5">
            <span className="mr-2 text-[12px] text-brand-gray-400">Viewport</span>
            {VIEWPORT_OPTIONS.map(({ value, label, icon: Icon }) => (
              <button
                key={value}
                type="button"
                onClick={() => setViewport(value)}
                className={cn(
                  'flex h-[30px] items-center gap-1.5 rounded-[6px] px-2.5 text-[12px] transition-colors',
                  viewport === value
                    ? 'bg-brand-blue text-white'
                    : 'border border-[#e5e5e5] text-brand-gray-500 hover:border-brand-blue hover:text-brand-blue'
                )}
              >
                <Icon className="size-3.5" />
                {label}
              </button>
            ))}
          </div>

          {/* Preview */}
          <div className="flex flex-1 items-center justify-center overflow-auto bg-[#f4f6fb] p-4" style={{ minHeight: 320 }}>
            {tpl.content ? (
              <div className="w-full self-start" style={{ maxWidth: Math.min(previewWidth, 860) }}>
                <TemplateThumbnail
                  content={tpl.content}
                  name={tpl.name ?? 'Template'}
                  audience="church"
                  width={previewWidth}
                  className="rounded-[8px] border border-[#ddd]"
                />
              </div>
            ) : (
              <div className="flex flex-col items-center gap-3 py-16 text-center">
                <Library className="size-12 text-brand-gray-300" />
                <p className="text-[13px] text-brand-gray-400">No preview available for this template.</p>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between gap-4 border-t border-[#f0f0f0] px-5 py-4">
            <p className="text-[12px] text-brand-gray-400">
              Installation creates a separate draft.
            </p>
            <div className="flex items-center gap-3">
              <Dialog.Close asChild>
                <button type="button" className="text-[13px] text-brand-gray-500 hover:text-[#333]">
                  Close
                </button>
              </Dialog.Close>
              <button
                type="button"
                disabled={installing || !tpl.content}
                onClick={() => void handleInstall()}
                className="flex h-[38px] items-center gap-2 rounded-[8px] bg-brand-blue px-5 text-[13px] font-semibold text-white hover:opacity-90 disabled:opacity-50"
              >
                {installing ? 'Installing…' : 'Install template'}
              </button>
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
      {stepUpDialog}
    </Dialog.Root>
  );
}

export default function TemplateLibraryPage() {
  const [templates, setTemplates] = useState<TemplateLibraryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [search, setSearch] = useState('');
  const [collection, setCollection] = useState('all');
  const [sort, setSort] = useState('newest');
  const [previewTpl, setPreviewTpl] = useState<TemplateLibraryItem | null>(null);

  const load = useCallback(() => {
    getTemplateCatalog()
      .then((data) => {
        setTemplates(data);
        setFailed(false);
      })
      .catch(() => setFailed(true))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  const collections = [...new Set(templates.map((t) => t.collection ?? '').filter(Boolean))].sort();

  const q = search.toLowerCase();
  const filtered = templates.filter(
    (t) =>
      (!q || `${t.name} ${t.description} ${t.collection}`.toLowerCase().includes(q)) &&
      (collection === 'all' || t.collection === collection)
  );

  const sorted = [...filtered].sort((a, b) => {
    if (sort === 'name_asc') return (a.name ?? '').localeCompare(b.name ?? '');
    if (sort === 'name_desc') return (b.name ?? '').localeCompare(a.name ?? '');
    return (b.createdAt ?? '').localeCompare(a.createdAt ?? '');
  });

  return (
    <div className="flex flex-col gap-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-4">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-[10px] bg-brand-blue/10">
            <Library className="size-5 text-brand-blue" />
          </span>
          <div>
            <span className="inline-block rounded-full bg-brand-blue/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-widest text-brand-blue">
              Design your next chapter
            </span>
            <h1 className="mt-1.5 text-[26px] font-bold lg:text-[32px]">Template library</h1>
            <p className="mt-1 text-[14px] text-brand-gray-500">
              Explore reusable designs. Preview first, install a draft, then make it your own.
            </p>
          </div>
        </div>
        <Link
          href="/ministry/site-templates"
          className="flex h-[38px] items-center gap-2 rounded-[8px] border border-[#ddd] px-4 text-[13px] font-medium text-[#333] hover:bg-[#f6f8fc]"
        >
          Installed templates
        </Link>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name or style"
          className="h-[38px] flex-1 min-w-[180px] max-w-[300px] rounded-[8px] border border-[#e5e5e5] bg-white px-3 text-[13px] outline-none focus:border-brand-blue"
        />
        <div className="relative">
          <select
            value={collection}
            onChange={(e) => setCollection(e.target.value)}
            className="h-[38px] appearance-none rounded-[8px] border border-[#e5e5e5] bg-white pl-3 pr-7 text-[13px] outline-none focus:border-brand-blue"
          >
            <option value="all">All collections</option>
            {collections.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 size-3.5 text-brand-gray-400" />
        </div>
        <div className="relative">
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="h-[38px] appearance-none rounded-[8px] border border-[#e5e5e5] bg-white pl-3 pr-7 text-[13px] outline-none focus:border-brand-blue"
          >
            {SORT_OPTIONS.map((s) => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 size-3.5 text-brand-gray-400" />
        </div>
        {!loading && !failed && (
          <p className="ml-auto text-[13px] text-brand-gray-400">
            {sorted.length} design{sorted.length !== 1 ? 's' : ''}
          </p>
        )}
      </div>

      {/* Template grid */}
      {loading ? (
        <p className="py-10 text-center text-[13px] text-brand-gray-400">Loading templates…</p>
      ) : failed ? (
        <LoadError message="Templates could not be loaded." onRetry={load} />
      ) : sorted.length === 0 ? (
        <div className="rounded-[14px] bg-white py-16 text-center">
          <Library className="mx-auto mb-3 size-10 text-brand-gray-300" />
          <p className="text-[14px] text-brand-gray-500">No templates found.</p>
          <p className="mt-1 text-[13px] text-brand-gray-400">
            {templates.length > 0 ? 'Try a different search or collection.' : 'The library has no designs yet.'}
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {sorted.map((tpl) => (
            <TemplateCard key={tpl.id} tpl={tpl} onPreview={setPreviewTpl} />
          ))}
        </div>
      )}

      {previewTpl && (
        <PreviewModal tpl={previewTpl} onClose={() => setPreviewTpl(null)} />
      )}
    </div>
  );
}

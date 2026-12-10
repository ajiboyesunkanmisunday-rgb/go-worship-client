'use client';

import { useCallback, useEffect, useState } from 'react';
import { ChevronDown, ChevronRight, Eye, Library, Monitor, Smartphone, Tablet, X } from 'lucide-react';
import {
  getSiteTemplateContent,
  getTenantSiteTemplates,
  installSiteTemplate,
  type SiteTemplate,
} from '@/lib/api/tenant';
import { useStepUp } from '@/components/ministry/use-step-up';
import { LoadError } from '@/components/shared/load-error';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import * as Dialog from '@radix-ui/react-dialog';
import Link from 'next/link';
import { TemplateThumbnail } from '@/components/landing/template-thumbnail';

const COLLECTIONS = [
  { value: 'all', label: 'Collection' },
  { value: 'church_services', label: 'Church services' },
  { value: 'giving', label: 'Giving' },
  { value: 'events', label: 'Events' },
  { value: 'subscription', label: 'Subscription' },
];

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

function familyLabel(tpl: SiteTemplate): string {
  const type = tpl.templateType ?? '';
  const map: Record<string, string> = {
    LANDING: 'Landing',
    GIVING: 'Giving',
    EVENT: 'Event',
    SUBSCRIPTION: 'Subscription',
  };
  return map[type.toUpperCase()] ?? type;
}

function suitabilityLabel(tpl: SiteTemplate): string {
  const type = tpl.templateType ?? '';
  const map: Record<string, string> = {
    LANDING: 'Church services',
    GIVING: 'Donations & giving',
    EVENT: 'Events & gatherings',
    SUBSCRIPTION: 'Membership',
  };
  return map[type.toUpperCase()] ?? 'General use';
}

function DesignDetailsPanel({ tpl }: { tpl: SiteTemplate }) {
  const [open, setOpen] = useState(false);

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
          {tpl.templateVersion && (
            <div className="flex items-center justify-between">
              <span>Version</span>
              <span className="font-medium text-[#333]">{tpl.templateVersion}</span>
            </div>
          )}
          {tpl.schemaVersion && (
            <div className="flex items-center justify-between">
              <span>Schema</span>
              <span className="font-medium text-[#333]">{tpl.schemaVersion}</span>
            </div>
          )}
          <div className="flex items-center justify-between">
            <span>Platform</span>
            <span className="font-medium text-[#333]">Go Worship</span>
          </div>
          {tpl.source && (
            <div className="flex items-center justify-between">
              <span>Source</span>
              <span className="font-medium text-[#333] capitalize">{tpl.source.toLowerCase()}</span>
            </div>
          )}
          {tpl.updatedAt && (
            <div className="flex items-center justify-between">
              <span>Updated</span>
              <span className="font-medium text-[#333]">
                {new Date(tpl.updatedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function TemplateCard({ tpl, onPreview }: { tpl: SiteTemplate; onPreview: (t: SiteTemplate) => void }) {
  const id = tpl.id ?? tpl.code ?? '';
  const family = familyLabel(tpl);
  const version = tpl.templateVersion ?? '';
  const familyVersion = [family, version].filter(Boolean).join(' / ');
  const suitability = suitabilityLabel(tpl);

  return (
    <div className="flex flex-col overflow-hidden rounded-[14px] border border-[#f0f0f0] bg-white">
      <div
        className="relative h-[150px] cursor-pointer bg-[#f7f8ff]"
        onClick={() => onPreview(tpl)}
      >
        {tpl.previewUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={tpl.previewUrl}
            alt={tpl.name ?? 'Template preview'}
            className="h-full w-full object-cover"
          />
        ) : tpl.content ? (
          <TemplateThumbnail content={tpl.content} name={tpl.name ?? id} audience="church" className="h-full" />
        ) : (
          <div className="flex h-full items-center justify-center">
            <Library className="size-10 text-brand-gray-300" />
          </div>
        )}
        <div className="absolute inset-0 flex items-center justify-center bg-black/0 opacity-0 transition-all group-hover:bg-black/10 group-hover:opacity-100" />
      </div>

      <div className="flex flex-1 flex-col gap-2.5 p-4">
        {familyVersion && (
          <p className="text-[11px] font-medium text-brand-gray-400 uppercase tracking-wide">
            {familyVersion}
          </p>
        )}

        <p className="text-[14px] font-semibold leading-snug text-[#1a1a1a]">
          {tpl.name || id}
        </p>

        <span className="inline-flex self-start rounded-full bg-[#eef3ff] px-2 py-0.5 text-[10px] font-medium text-brand-blue">
          {suitability}
        </span>

        {tpl.description && (
          <p className="line-clamp-2 text-[12px] leading-relaxed text-brand-gray-500">
            {tpl.description}
          </p>
        )}

        <div className="mt-auto flex items-center justify-between pt-1 text-[11px] text-brand-gray-400">
          {version && <span>v{version}</span>}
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

function PreviewModal({ tpl, onClose, onInstalled }: { tpl: SiteTemplate; onClose: () => void; onInstalled: () => void }) {
  const { runWithStepUp, stepUpDialog } = useStepUp();
  const [viewport, setViewport] = useState('desktop');
  const [installing, setInstalling] = useState(false);
  const family = familyLabel(tpl);
  const version = tpl.templateVersion ?? '';
  const familyVersion = [family, version].filter(Boolean).join(' / ');
  const suitability = suitabilityLabel(tpl);

  const iframeWidth = VIEWPORT_WIDTHS[viewport] ?? 1280;

  const handleInstall = async () => {
    if (!tpl.id) return;
    setInstalling(true);
    try {
      const content = await getSiteTemplateContent(tpl.id);
      await runWithStepUp(
        () => installSiteTemplate(tpl, content),
        () => {
          toast.success('A draft has been created from this template.');
          onInstalled();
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
              {familyVersion && (
                <p className="text-[11px] font-medium uppercase tracking-wide text-brand-gray-400">
                  {familyVersion}
                </p>
              )}
              <Dialog.Title className="text-[18px] font-bold leading-tight">
                {tpl.name ?? 'Template'}
              </Dialog.Title>
              {tpl.description && (
                <p className="mt-0.5 text-[13px] text-brand-gray-500">{tpl.description}</p>
              )}
              <span className="mt-1 inline-flex self-start rounded-full bg-[#eef3ff] px-2 py-0.5 text-[10px] font-medium text-brand-blue">
                {suitability}
              </span>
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

          {/* Preview iframe */}
          <div className="flex flex-1 items-center justify-center overflow-auto bg-[#f4f6fb] p-4" style={{ minHeight: 320 }}>
            {tpl.previewUrl ? (
              <div
                className="overflow-hidden rounded-[8px] border border-[#ddd] bg-white shadow-sm transition-all"
                style={{ width: Math.min(iframeWidth, 860), maxWidth: '100%' }}
              >
                <iframe
                  src={tpl.previewUrl}
                  title={tpl.name ?? 'Template preview'}
                  className="block"
                  style={{ width: iframeWidth, height: 440, transform: `scale(${Math.min(860, iframeWidth) / iframeWidth})`, transformOrigin: 'top left' }}
                  sandbox="allow-scripts allow-same-origin"
                />
              </div>
            ) : tpl.content ? (
              <div className="w-full self-start" style={{ maxWidth: Math.min(iframeWidth, 860) }}>
                <TemplateThumbnail
                  content={tpl.content}
                  name={tpl.name ?? 'Template'}
                  audience="church"
                  width={iframeWidth}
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
                disabled={installing || !tpl.id}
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
  const [templates, setTemplates] = useState<SiteTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [search, setSearch] = useState('');
  const [collection, setCollection] = useState('all');
  const [sort, setSort] = useState('newest');
  const [previewTpl, setPreviewTpl] = useState<SiteTemplate | null>(null);

  const load = useCallback(() => {
    getTenantSiteTemplates()
      .then((data) => {
        setTemplates(data);
        setFailed(false);
      })
      .catch(() => setFailed(true))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = templates.filter((t) => {
    const q = search.toLowerCase();
    if (q && !((t.name ?? '').toLowerCase().includes(q) || (t.description ?? '').toLowerCase().includes(q))) {
      return false;
    }
    if (collection !== 'all') {
      const type = (t.templateType ?? '').toLowerCase();
      if (collection === 'church_services' && type !== 'landing') return false;
      if (collection !== 'church_services' && type !== collection) return false;
    }
    return true;
  });

  const sorted = [...filtered].sort((a, b) => {
    if (sort === 'name_asc') return (a.name ?? '').localeCompare(b.name ?? '');
    if (sort === 'name_desc') return (b.name ?? '').localeCompare(a.name ?? '');
    return new Date(b.publishedAt ?? b.updatedAt ?? 0).getTime() - new Date(a.publishedAt ?? a.updatedAt ?? 0).getTime();
  });

  const churchServiceTemplates = sorted.filter(
    (t) => !t.templateType || t.templateType.toUpperCase() === 'LANDING'
  );
  const otherTemplates = sorted.filter(
    (t) => t.templateType && t.templateType.toUpperCase() !== 'LANDING'
  );

  return (
    <div className="flex flex-col gap-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-4">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-[10px] bg-[#e9f0ff]">
            <Library className="size-5 text-brand-blue" />
          </span>
          <div>
            <span className="inline-block rounded-full bg-[#eef3ff] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-widest text-brand-blue">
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
            {COLLECTIONS.map((c) => (
              <option key={c.value} value={c.value}>{c.label}</option>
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
            {sorted.length} design{sorted.length !== 1 ? 's' : ''} · Church services collection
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
            Installed templates appear here. Contact your platform administrator to explore more.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-6">
          {churchServiceTemplates.length > 0 && (
            <section>
              <span className="mb-4 inline-block rounded-full bg-[#f0f4ff] px-3 py-1 text-[10px] font-semibold uppercase tracking-widest text-brand-blue">
                For church services
              </span>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {churchServiceTemplates.map((tpl) => (
                  <TemplateCard key={tpl.id ?? tpl.code ?? tpl.name} tpl={tpl} onPreview={setPreviewTpl} />
                ))}
              </div>
            </section>
          )}
          {otherTemplates.length > 0 && (
            <section>
              <p className="mb-4 text-[14px] font-semibold text-[#333]">Other templates</p>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {otherTemplates.map((tpl) => (
                  <TemplateCard key={tpl.id ?? tpl.code ?? tpl.name} tpl={tpl} onPreview={setPreviewTpl} />
                ))}
              </div>
            </section>
          )}
          {churchServiceTemplates.length === 0 && otherTemplates.length === 0 && (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {sorted.map((tpl) => (
                <TemplateCard key={tpl.id ?? tpl.code ?? tpl.name} tpl={tpl} onPreview={setPreviewTpl} />
              ))}
            </div>
          )}
        </div>
      )}

      {previewTpl && (
        <PreviewModal tpl={previewTpl} onClose={() => setPreviewTpl(null)} onInstalled={load} />
      )}
    </div>
  );
}

'use client';

import { useEffect, useState } from 'react';
import { Library, ExternalLink } from 'lucide-react';
import { getTenantSiteTemplates, type SiteTemplate } from '@/lib/api/tenant';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

function formatDate(iso: string) {
  try {
    return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  } catch {
    return '';
  }
}

const TEMPLATE_TYPES = ['ALL', 'LANDING', 'GIVING', 'EVENT', 'SUBSCRIPTION'] as const;
type FilterType = (typeof TEMPLATE_TYPES)[number];

export default function TemplateLibraryPage() {
  const [templates, setTemplates] = useState<SiteTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<FilterType>('ALL');

  useEffect(() => {
    getTenantSiteTemplates()
      .then((data) => setTemplates(data))
      .catch(() => { setTemplates([]); toast.error('Could not load templates.'); })
      .finally(() => setLoading(false));
  }, []);

  const displayed = filter === 'ALL'
    ? templates
    : templates.filter((t) => t.templateType?.toUpperCase() === filter);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-start gap-4">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-[10px] bg-[#e9f0ff]">
          <Library className="size-5 text-brand-blue" />
        </span>
        <div>
          <h1 className="text-[26px] font-bold lg:text-[32px]">Template library</h1>
          <p className="mt-1 text-[14px] text-brand-gray-500">
            Browse and manage your church&apos;s site templates.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-[#ededed] pb-2">
        {TEMPLATE_TYPES.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setFilter(t)}
            className={cn(
              'rounded-full px-3 py-1 text-[12px] font-medium transition-colors',
              filter === t
                ? 'bg-brand-blue text-white'
                : 'bg-[#f4f4f4] text-brand-gray-500 hover:bg-[#eaeaea]',
            )}
          >
            {t === 'ALL' ? 'All' : t.charAt(0) + t.slice(1).toLowerCase()}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="py-10 text-center text-[13px] text-brand-gray-400">Loading templates…</p>
      ) : displayed.length === 0 ? (
        <div className="rounded-[14px] bg-white py-16 text-center">
          <Library className="mx-auto mb-3 size-10 text-brand-gray-300" />
          <p className="text-[14px] text-brand-gray-500">No templates found.</p>
          <p className="mt-1 text-[13px] text-brand-gray-400">
            Templates installed on your site appear here.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {displayed.map((tpl) => {
            const id = tpl.id ?? tpl.code ?? '';
            return (
              <div
                key={id}
                className="flex flex-col overflow-hidden rounded-[14px] border border-[#f0f0f0] bg-white"
              >
                {tpl.previewUrl ? (
                  <img
                    src={tpl.previewUrl}
                    alt={tpl.name ?? 'Template preview'}
                    className="h-[140px] w-full object-cover"
                  />
                ) : (
                  <div className="flex h-[140px] items-center justify-center bg-[#f7f8ff]">
                    <Library className="size-10 text-brand-gray-300" />
                  </div>
                )}
                <div className="flex flex-1 flex-col gap-2 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-[14px] font-semibold text-[#1a1a1a]">
                      {tpl.name || id}
                    </p>
                    {tpl.status && (
                      <span className={cn(
                        'shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold',
                        tpl.status === 'PUBLISHED' || tpl.status === 'ACTIVE'
                          ? 'bg-[#e6f9ee] text-[#22a45d]'
                          : 'bg-[#f5f5f5] text-brand-gray-500',
                      )}>
                        {tpl.status}
                      </span>
                    )}
                  </div>
                  {tpl.description && (
                    <p className="line-clamp-2 text-[12px] text-brand-gray-500">{tpl.description}</p>
                  )}
                  <div className="mt-auto flex items-center justify-between pt-2">
                    <span className="text-[11px] text-brand-gray-400">
                      {tpl.templateType || ''}
                      {tpl.publishedAt ? ` · ${formatDate(tpl.publishedAt)}` : ''}
                    </span>
                    {tpl.previewUrl && (
                      <a
                        href={tpl.previewUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center gap-1 text-[12px] text-brand-blue hover:underline"
                      >
                        Preview
                        <ExternalLink className="size-3" />
                      </a>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

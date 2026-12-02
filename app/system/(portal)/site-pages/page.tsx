'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { FileText, ExternalLink, Eye, EyeOff } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  getSystemSiteTemplates,
  publishSystemSiteTemplate,
  unpublishSystemSiteTemplate,
} from '@/lib/api/system';
import { toast } from 'sonner';

type PageDef = {
  key: string;
  templateType: string;
  label: string;
  description: string;
  slug: string;
};

const PAGE_DEFS: PageDef[] = [
  {
    key: 'terms',
    templateType: 'TERMS',
    label: 'Terms and Conditions',
    description: 'Platform terms of service shown to all users.',
    slug: 'terms',
  },
  {
    key: 'privacy',
    templateType: 'PRIVACY',
    label: 'Privacy Notice',
    description: 'Privacy policy and data handling disclosure.',
    slug: 'privacy',
  },
  {
    key: 'support',
    templateType: 'SUPPORT',
    label: 'Support',
    description: 'Help and contact information for users.',
    slug: 'support',
  },
  {
    key: 'documentation',
    templateType: 'DOCUMENTATION',
    label: 'Documentation',
    description: 'Platform guides and usage documentation.',
    slug: 'documentation',
  },
  {
    key: 'downloads',
    templateType: 'DOWNLOADS',
    label: 'Downloads',
    description: 'Downloadable resources and assets.',
    slug: 'downloads',
  },
];

type TemplateRecord = Record<string, unknown> & {
  id?: string;
  templateId?: string;
  templateType?: string;
  status?: string;
  published?: boolean;
  name?: string;
};

function isPublished(t: TemplateRecord | undefined): boolean {
  if (!t) return false;
  return !!(t.published || /published/i.test(String(t.status ?? '')));
}

export default function SystemSitePagesPage() {
  const [templates, setTemplates] = useState<TemplateRecord[]>([]);
  const [toggling, setToggling] = useState<string | null>(null);

  const reload = useCallback(() => {
    getSystemSiteTemplates()
      .then((data) => setTemplates(Array.isArray(data) ? (data as TemplateRecord[]) : []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  const findTemplate = (def: PageDef): TemplateRecord | undefined =>
    templates.find(
      (t) =>
        String(t.templateType ?? '').toUpperCase() === def.templateType ||
        String(t.name ?? '').toLowerCase().includes(def.key)
    );

  const handleToggle = async (def: PageDef) => {
    const tpl = findTemplate(def);
    if (!tpl) {
      toast.error('Page template not found. Create it first via Site Templates.');
      return;
    }
    const tid = String(tpl.id ?? tpl.templateId ?? '');
    if (!tid) return;
    setToggling(def.key);
    try {
      if (isPublished(tpl)) {
        await unpublishSystemSiteTemplate(tid);
        toast.success(`${def.label} hidden from public.`);
      } else {
        await publishSystemSiteTemplate(tid);
        toast.success(`${def.label} published.`);
      }
      reload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Action failed.');
    } finally {
      setToggling(null);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-[26px] font-bold lg:text-[32px]">Website Information</h1>
        <p className="mt-1 text-[14px] text-[#666]">
          Manage public-facing policy and resource pages shown on the platform website.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {PAGE_DEFS.map((def) => {
          const tpl = findTemplate(def);
          const pub = isPublished(tpl);
          const busy = toggling === def.key;

          return (
            <div
              key={def.key}
              className="flex flex-col gap-4 rounded-[16px] border border-[#eee] bg-white p-6"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-[10px] bg-[#f0f4ff]">
                  <FileText className="size-5 text-brand-blue" />
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleToggle(def)}
                  title={pub ? 'Hide page' : 'Publish page'}
                  className={cn(
                    'flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-medium transition-colors',
                    pub
                      ? 'bg-[#e7f7ee] text-[#34a853] hover:bg-[#d4f1df]'
                      : 'bg-[#f5f5f5] text-[#666] hover:bg-[#eee]',
                    busy && 'opacity-50'
                  )}
                >
                  {pub ? (
                    <>
                      <Eye className="size-3.5" />
                      Published
                    </>
                  ) : (
                    <>
                      <EyeOff className="size-3.5" />
                      Not public
                    </>
                  )}
                </button>
              </div>

              <div>
                <h3 className="text-[16px] font-bold text-[#111]">{def.label}</h3>
                <p className="mt-1 text-[13px] text-[#666]">{def.description}</p>
              </div>

              <div className="mt-auto flex items-center gap-3">
                <Link
                  href={`/system/site-pages/edit/${def.key}`}
                  className="flex h-[36px] flex-1 items-center justify-center rounded-[8px] bg-brand-blue text-[13px] font-medium text-white transition-opacity hover:opacity-90"
                >
                  Edit content
                </Link>
                {pub && (
                  <a
                    href={`/${def.slug}`}
                    target="_blank"
                    rel="noreferrer"
                    className="flex size-[36px] shrink-0 items-center justify-center rounded-[8px] border border-[#eee] text-[#666] transition-colors hover:border-brand-blue hover:text-brand-blue"
                    title="View public page"
                  >
                    <ExternalLink className="size-4" />
                  </a>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

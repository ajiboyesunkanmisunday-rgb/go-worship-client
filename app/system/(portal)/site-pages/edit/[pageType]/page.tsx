'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Save, Globe, EyeOff } from 'lucide-react';
import {
  getSystemSiteTemplates,
  getSystemSiteTemplateContent,
  updateSystemSiteTemplate,
  updateSystemSiteTemplateContent,
  createSystemSiteTemplate,
  publishSystemSiteTemplate,
  unpublishSystemSiteTemplate,
} from '@/lib/api/system';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { VerifySensitiveAction } from '@/components/ui/verify-sensitive-action';

const PAGE_META: Record<string, { templateType: string; label: string }> = {
  terms: { templateType: 'TERMS', label: 'Terms and Conditions' },
  privacy: { templateType: 'PRIVACY', label: 'Privacy Notice' },
  support: { templateType: 'SUPPORT', label: 'Support' },
  documentation: { templateType: 'DOCUMENTATION', label: 'Documentation' },
  downloads: { templateType: 'DOWNLOADS', label: 'Downloads' },
};

type TemplateRecord = Record<string, unknown> & {
  id?: string;
  templateId?: string;
  templateType?: string;
  status?: string;
  published?: boolean;
  name?: string;
  content?: string;
  htmlContent?: string;
  body?: string;
};

function extractContent(raw: Record<string, unknown>): string {
  return String(raw.content ?? raw.htmlContent ?? raw.body ?? raw.text ?? '');
}

function isPublished(t: TemplateRecord | undefined): boolean {
  if (!t) return false;
  return !!(t.published || /published/i.test(String(t.status ?? '')));
}

export default function SitePageEditPage() {
  const params = useParams();
  const router = useRouter();
  const pageType = String(params.pageType ?? '');
  const meta = PAGE_META[pageType];

  const [template, setTemplate] = useState<TemplateRecord | null>(null);
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [backendUnavailable, setBackendUnavailable] = useState(false);
  const [verifyOpen, setVerifyOpen] = useState(false);

  const getTemplateId = (t: TemplateRecord | null): string =>
    String(t?.id ?? t?.templateId ?? '');

  const loadPage = useCallback(async () => {
    if (!meta) return;
    setLoading(true);
    try {
      const all = (await getSystemSiteTemplates()) as TemplateRecord[];
      const found = Array.isArray(all)
        ? all.find(
            (t) =>
              String(t.templateType ?? '').toUpperCase() === meta.templateType ||
              String(t.name ?? '').toLowerCase().includes(pageType)
          )
        : undefined;

      if (found) {
        setTemplate(found);
        const tid = getTemplateId(found);
        if (tid) {
          try {
            const raw = await getSystemSiteTemplateContent(tid);
            setContent(extractContent(raw));
          } catch {
            setContent(extractContent(found));
          }
        }
      } else {
        setTemplate(null);
        setContent('');
      }
    } catch (err) {
      const status = (err as { status?: number }).status;
      const msg = err instanceof Error ? err.message : '';
      const inaccessible =
        status === 403 || (status !== undefined && status >= 500) ||
        msg.includes('403') || msg.toLowerCase().includes('forbidden');
      if (inaccessible) {
        setBackendUnavailable(true);
      } else {
        toast.error('Failed to load page.');
      }
    } finally {
      setLoading(false);
    }
  }, [meta, pageType]);

  useEffect(() => {
    void loadPage();
  }, [loadPage]);

  const ensureTemplate = async (): Promise<TemplateRecord> => {
    if (template) return template;
    const created = (await createSystemSiteTemplate({
      name: meta.label,
      templateType: meta.templateType,
    })) as TemplateRecord;
    setTemplate(created);
    return created;
  };

  const handleSaveDraft = async () => {
    if (!meta) return;
    setSaving(true);
    try {
      const tpl = await ensureTemplate();
      const tid = getTemplateId(tpl);
      try {
        await updateSystemSiteTemplateContent(tid, { content, htmlContent: content });
      } catch {
        await updateSystemSiteTemplate(tid, {
          name: meta.label,
          templateType: meta.templateType,
          content,
        });
      }
      toast.success('Draft saved.');
      await loadPage();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveAndPublish = async () => {
    if (!meta) return;
    setPublishing(true);
    try {
      const tpl = await ensureTemplate();
      const tid = getTemplateId(tpl);
      try {
        await updateSystemSiteTemplateContent(tid, { content, htmlContent: content });
      } catch {
        await updateSystemSiteTemplate(tid, {
          name: meta.label,
          templateType: meta.templateType,
          content,
        });
      }
      await publishSystemSiteTemplate(tid);
      toast.success(`${meta.label} saved and published.`);
      await loadPage();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Publish failed.');
    } finally {
      setPublishing(false);
    }
  };

  const handleHide = async () => {
    if (!template) return;
    const tid = getTemplateId(template);
    if (!tid) return;
    setSaving(true);
    try {
      await unpublishSystemSiteTemplate(tid);
      toast.success('Page hidden from public.');
      await loadPage();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Action failed.');
    } finally {
      setSaving(false);
    }
  };

  if (!meta) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-[14px] text-[#666]">
        Page type not recognised.{' '}
        <Link href="/system/site-pages" className="text-brand-blue underline">
          Back to Website Information
        </Link>
      </div>
    );
  }

  const pub = isPublished(template ?? undefined);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-3">
        <Link
          href="/system/site-pages"
          className="flex size-9 shrink-0 items-center justify-center rounded-[8px] border border-[#eee] text-[#666] transition-colors hover:border-brand-blue hover:text-brand-blue"
        >
          <ArrowLeft className="size-4" />
        </Link>
        <div>
          <span className="inline-block rounded-full bg-[#1a1a1a] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-widest text-white">
            Text studio
          </span>
          <h1 className="mt-1 text-[22px] font-bold lg:text-[28px]">{meta.label}</h1>
          <p className="text-[13px] text-[#666]">
            Status:{' '}
            <span
              className={cn(
                'font-medium',
                pub ? 'text-[#34a853]' : 'text-[#999]'
              )}
            >
              {pub ? 'Published' : 'Draft / hidden'}
            </span>
          </p>
        </div>
      </div>

      {loading ? (
        <div className="rounded-[16px] bg-white p-10 text-center text-[13px] text-[#999]">
          Loading…
        </div>
      ) : backendUnavailable ? (
        <div className="rounded-[16px] border border-[#f5c842]/40 bg-[#fffbeb] p-8">
          <p className="text-[15px] font-semibold text-[#92650a]">Content management unavailable</p>
          <p className="mt-2 text-[13px] text-[#92650a]">
            The backend API for this feature returned an access error. The public page is served
            as a built-in route and is always available at the link below.
          </p>
          <a
            href={`/${pageType}`}
            target="_blank"
            rel="noreferrer"
            className="mt-4 inline-flex items-center gap-2 text-[13px] font-medium text-brand-blue hover:underline"
          >
            <Globe className="size-4" />
            View public {meta.label} page
          </a>
        </div>
      ) : (
        <div className="rounded-[16px] bg-white p-6">
          <label className="mb-2 block text-[13px] font-medium text-[#333]">
            Page content (HTML)
          </label>
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows={20}
            placeholder="<p>Enter your page content here...</p>"
            className="w-full resize-y rounded-[10px] border border-[#ddd] p-4 font-mono text-[13px] leading-relaxed text-[#333] outline-none focus:border-brand-blue"
          />
          <p className="mt-1.5 text-[11px] text-[#999]">
            HTML is accepted. Use &lt;p&gt;, &lt;h2&gt;, &lt;ul&gt;, &lt;a&gt; tags for formatting.
          </p>

          <div className="mt-5 flex flex-col gap-3">
            <p className="text-[12px] text-[#999]">
              Local draft · verification occurs only when saving
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={saving || publishing}
                onClick={() => void handleSaveAndPublish()}
                className="flex h-[42px] items-center gap-2 rounded-[8px] bg-brand-blue px-5 text-[13px] font-medium text-white disabled:opacity-50 hover:opacity-90 transition-opacity"
              >
                <Globe className="size-4" />
                {publishing ? 'Publishing…' : 'Save and publish'}
              </button>

              <button
                type="button"
                disabled={saving || publishing}
                onClick={() => setVerifyOpen(true)}
                className="flex h-[42px] items-center gap-2 rounded-[8px] border border-[#ddd] px-5 text-[13px] font-medium text-[#333] disabled:opacity-50 hover:bg-[#f5f5f5] transition-colors"
              >
                <Save className="size-4" />
                {saving ? 'Saving…' : 'Save draft and verify'}
              </button>

              {pub && (
                <button
                  type="button"
                  disabled={saving || publishing}
                  onClick={() => void handleHide()}
                  className="flex h-[42px] items-center gap-2 rounded-[8px] border border-[#eee] px-4 text-[13px] text-[#999] disabled:opacity-50 hover:bg-[#f5f5f5] transition-colors"
                >
                  <EyeOff className="size-4" />
                  Hide page
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      <VerifySensitiveAction
        open={verifyOpen}
        onOpenChange={setVerifyOpen}
        onVerify={async () => {
          await handleSaveDraft();
        }}
        actionLabel="Save draft"
      />
    </div>
  );
}

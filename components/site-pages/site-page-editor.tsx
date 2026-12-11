'use client';

import { LoadError } from '@/components/shared/load-error';
import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Globe, EyeOff } from 'lucide-react';
import {
  getSitePages,
  updateSitePage,
  uploadSitePageDocument,
  SITE_PAGES_ADMIN,
  type SitePageScope,
  type SitePageView,
} from '@/lib/api/site-pages';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { StepUpMfaDialog, isStepUpChallenge, type StepUpMfaChallengeResponse } from '@/components/shared/step-up-mfa-dialog';

const PAGE_META: Record<string, string> = {
  terms:     'Terms and conditions',
  privacy:   'Privacy notice',
  support:   'Support',
  docs:      'Documentation',
  downloads: 'Downloads',
};

export function SitePageEditor({ scope }: { scope: SitePageScope }) {
  const params = useParams();
  const slug = String(params.pageType ?? '');
  const label = PAGE_META[slug];

  const [page, setPage] = useState<SitePageView | null>(null);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [mode, setMode] = useState<'TEXT' | 'DOCUMENT'>('TEXT');
  const [uploadId, setUploadId] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [challenge, setChallenge] = useState<StepUpMfaChallengeResponse | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    setLoadFailed(false);
    setError('');
    try {
      const rows = await getSitePages(scope);
      const found = Array.isArray(rows) ? rows.find((p) => p.slug === slug) : null;
      if (found) {
        setPage(found);
        setTitle(found.title);
        setBody(found.body ?? '');
        setMode(found.mode ?? 'TEXT');
      } else {
        // Page not yet created — set sensible defaults so user can start fresh.
        setPage(null);
        setTitle(label ?? slug);
        setBody('');
        setMode('TEXT');
      }
    } catch {
      setLoadFailed(true);
    } finally {
      setLoading(false);
    }
  }, [scope, slug, label]);

  useEffect(() => { void reload(); }, [reload]);

  const handleUpload = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    setError('');
    try {
      if (file.size > 5 * 1024 * 1024) throw new Error('Choose a PDF or Word DOCX file up to 5 MB.');
      const staged = await uploadSitePageDocument(scope, slug, file);
      setUploadId(staged.uploadId);
      setMode('DOCUMENT');
      setBody(staged.extractedText ?? '');
      setNotice(
        staged.contentType === 'application/pdf' && !staged.extractedText.trim()
          ? 'PDF prepared without selectable text. Save or publish within 10 minutes.'
          : 'Document prepared. Save or publish within 10 minutes.'
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Upload failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleSave = async (published: boolean) => {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const payload = {
        title: title.trim() || (label ?? slug),
        body: mode === 'TEXT' ? body : '',
        mode,
        published,
        uploadId: uploadId || null,
        expectedRevision: page?.revision ?? 0,
      };
      if (new TextEncoder().encode(JSON.stringify(payload)).length > 56000) {
        throw new Error('Text is too large. Upload it as a PDF or Word DOCX document instead.');
      }
      const result = await updateSitePage(scope, slug, payload);
      if (isStepUpChallenge(result)) {
        setChallenge(result);
        return;
      }
      setUploadId('');
      setNotice(published ? 'Page published.' : 'Draft saved. This page is not public.');
      await reload();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Save failed.');
    } finally {
      setBusy(false);
    }
  };

  if (!label) {
    return (
      <div className="py-20 text-center text-[14px] text-[#666]">
        Page type not recognised.{' '}
        <Link href={SITE_PAGES_ADMIN[scope]} className="text-brand-blue underline">
          Back to Website Information
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-3">
        <Link
          href={SITE_PAGES_ADMIN[scope]}
          className="flex size-9 shrink-0 items-center justify-center rounded-[8px] border border-[#eee] text-[#666] transition-colors hover:border-brand-blue hover:text-brand-blue"
        >
          <ArrowLeft className="size-4" />
        </Link>
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-widest text-[#999]">/{slug}</p>
          <h1 className="mt-0.5 text-[22px] font-bold lg:text-[28px]">{label}</h1>
          <p className="text-[13px] text-[#666]">
            Status:{' '}
            <span className={cn('font-medium', page?.published ? 'text-[#34a853]' : 'text-[#999]')}>
              {page?.published ? 'Published' : 'Draft / hidden'}
            </span>
          </p>
        </div>
      </div>

      {error && (
        <div className="rounded-[10px] border border-red-200 bg-red-50 px-4 py-3 text-[13px] text-red-700">
          {error}
        </div>
      )}
      {notice && (
        <div className="rounded-[10px] border border-green-200 bg-green-50 px-4 py-3 text-[13px] text-green-700">
          {notice}
        </div>
      )}

      {loading ? (
        <div className="rounded-[16px] bg-white p-10 text-center text-[13px] text-[#999]">Loading…</div>
      ) : loadFailed ? (
        // Saving a page that did not load would overwrite it with an empty form.
        <LoadError message="This page could not be loaded." onRetry={() => void reload()} />
      ) : (
        <div className="rounded-[16px] bg-white p-6">
          <div className="mb-4 flex flex-col gap-1.5">
            <label className="text-[13px] font-medium text-[#333]">Page title</label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              maxLength={180}
              disabled={busy}
              className="h-[42px] rounded-[8px] border border-[#ddd] px-3 text-[13px] outline-none focus:border-brand-blue"
            />
          </div>

          <div className="mb-4 flex gap-6 text-[13px]">
            <label className="flex items-center gap-2">
              <input
                type="radio"
                checked={mode === 'TEXT'}
                onChange={() => { setMode('TEXT'); setUploadId(''); }}
                disabled={busy}
                className="accent-brand-blue"
              />
              Paste or write text
            </label>
            <label className="flex items-center gap-2">
              <input
                type="radio"
                checked={mode === 'DOCUMENT'}
                onChange={() => setMode('DOCUMENT')}
                disabled={busy}
                className="accent-brand-blue"
              />
              Upload a document
            </label>
          </div>

          {mode === 'TEXT' ? (
            <div className="flex flex-col gap-1.5">
              <label className="text-[13px] font-medium text-[#333]">Page content</label>
              <textarea
                value={body}
                onChange={(e) => setBody(e.target.value)}
                rows={18}
                maxLength={100000}
                disabled={busy}
                className="w-full resize-y rounded-[10px] border border-[#ddd] p-4 text-[13px] leading-relaxed text-[#333] outline-none focus:border-brand-blue"
              />
              <p className="text-[11px] text-[#999]">
                Plain text is displayed safely. Keep headings on separate lines and leave a blank line between sections.
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              <label className="text-[13px] font-medium text-[#333]">
                PDF or Word DOCX · maximum 5 MB
                <input
                  type="file"
                  accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                  disabled={busy}
                  className="mt-1 block text-[13px]"
                  onChange={(e) => { void handleUpload(e.target.files?.[0]); e.target.value = ''; }}
                />
              </label>
              {page?.fileName && <p className="text-[13px]"><strong>Current document:</strong> {page.fileName}</p>}
              {body && (
                <details className="text-[13px]">
                  <summary className="cursor-pointer text-brand-blue">Extracted text preview</summary>
                  <div className="mt-2 max-h-60 overflow-y-auto rounded-[8px] border border-[#eee] p-3 text-[12px] text-[#555]">
                    {body}
                  </div>
                </details>
              )}
            </div>
          )}

          <p className="mt-4 text-[12px] text-[#999]">
            Publishing marks the content as public. Saving as a draft marks it as not public.
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleSave(true)}
              className="flex h-[42px] items-center gap-2 rounded-[8px] bg-brand-blue px-5 text-[13px] font-medium text-white disabled:opacity-50 hover:opacity-90"
            >
              <Globe className="size-4" />
              {busy ? 'Saving…' : 'Save and publish'}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleSave(false)}
              className="flex h-[42px] items-center gap-2 rounded-[8px] border border-[#ddd] px-5 text-[13px] text-[#333] disabled:opacity-50 hover:bg-[#f5f5f5]"
            >
              {busy ? 'Saving…' : 'Save draft · hide page'}
            </button>
            {page?.published && (
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleSave(false)}
                className="flex h-[42px] items-center gap-2 rounded-[8px] border border-[#eee] px-4 text-[13px] text-[#999] disabled:opacity-50 hover:bg-[#f5f5f5]"
              >
                <EyeOff className="size-4" />
                Hide page
              </button>
            )}
          </div>
        </div>
      )}

      {challenge && (
        <StepUpMfaDialog
          challenge={challenge}
          onSuccess={() => { setChallenge(null); setUploadId(''); void reload(); }}
          onClose={() => setChallenge(null)}
        />
      )}
    </div>
  );
}

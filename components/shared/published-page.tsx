'use client';

import { useCallback } from 'react';
import { FileDown } from 'lucide-react';
import { getPublicSitePage, publicSitePageFileUrl } from '@/lib/api/public';
import { useLoad } from '@/lib/api/use-load';
import { LoadError } from '@/components/shared/load-error';
import { cn } from '@/lib/utils';

/**
 * Heading and content of a public page managed under Website information in the
 * system portal. `title` is the heading until the page is published, and
 * `fallback` is the text shown until then.
 */
export function PublishedPage({
  slug,
  eyebrow,
  title,
  unpublishedMessage,
  fallback,
  centered = false,
}: {
  slug: string;
  eyebrow: string;
  title: string;
  unpublishedMessage?: string;
  fallback?: React.ReactNode;
  centered?: boolean;
}) {
  const load = useCallback(() => getPublicSitePage(slug), [slug]);
  const { data: page, loading, failed, reload } = useLoad(load);
  const published = page?.published ? page : null;

  return (
    <>
      <div className={cn('mb-10', centered && 'text-center')}>
        <p className="text-[13px] font-medium uppercase tracking-wider text-brand-blue">{eyebrow}</p>
        <h1 className="mt-2 text-[36px] font-bold text-[#111] lg:text-[48px]">
          {published?.title || title}
        </h1>
        {published?.updatedAt && (
          <p className="mt-3 text-[15px] text-[#777]">
            Last updated:{' '}
            {new Date(published.updatedAt).toLocaleDateString(undefined, { dateStyle: 'long' })}
          </p>
        )}
      </div>

      {!published && fallback ? (
        fallback
      ) : loading ? (
        <p role="status" className="text-center text-[14px] text-[#777]">
          Loading…
        </p>
      ) : failed || !page ? (
        <LoadError message="This page could not be loaded." onRetry={reload} />
      ) : !published ? (
        <p className="rounded-[12px] border border-[#eee] px-6 py-8 text-center text-[15px] text-[#666]">
          {unpublishedMessage}
        </p>
      ) : (
        <div className="text-[15px] leading-relaxed text-[#333]">
          {published.body && <div className="whitespace-pre-wrap break-words">{published.body}</div>}
          {published.mode === 'DOCUMENT' && (
            <a
              href={publicSitePageFileUrl(slug)}
              download={published.fileName ?? true}
              className="mt-6 inline-flex items-center gap-2 font-medium text-brand-blue hover:underline"
            >
              <FileDown className="size-5" aria-hidden="true" />
              Download {published.fileName ?? 'document'}
            </a>
          )}
        </div>
      )}
    </>
  );
}

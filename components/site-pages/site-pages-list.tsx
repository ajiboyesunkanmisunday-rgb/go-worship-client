'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { FileText, ExternalLink, Eye, EyeOff } from 'lucide-react';
import { cn } from '@/lib/utils';
import { getSitePages, setSitePagePublished, SITE_PAGES_ADMIN, type SitePageScope, type SitePageView } from '@/lib/api/site-pages';
import { toast } from 'sonner';
import { UnavailableNotice } from '@/components/shared/unavailable-notice';
import { LoadError } from '@/components/shared/load-error';
import { StepUpMfaDialog, isStepUpChallenge, type StepUpMfaChallengeResponse } from '@/components/shared/step-up-mfa-dialog';

type PageKind = { slug: string; label: string; about: string; publicPath?: string };

const PAGE_KINDS: PageKind[] = [
  { slug: 'terms',    label: 'Terms and conditions', about: 'Legal terms governing use of the website.' },
  { slug: 'privacy',  label: 'Privacy notice', about: 'How personal data is collected and processed.' },
  { slug: 'support',  label: 'Support', about: 'Help resources and support contact information.' },
  { slug: 'docs',     label: 'Documentation', about: 'Guides and reference documentation for visitors.', publicPath: '/documentation' },
  { slug: 'downloads', label: 'Downloads', about: 'Files, apps and materials to download.' },
];

export function SitePagesList({
  scope,
  embedded = false,
}: {
  scope: SitePageScope;
  /** As a section of another page, with a link to the full screen. */
  embedded?: boolean;
}) {
  const [pages, setPages] = useState<SitePageView[]>([]);
  const [toggling, setToggling] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const [challenge, setChallenge] = useState<StepUpMfaChallengeResponse | null>(null);

  const reload = useCallback(async () => {
    try {
      const rows = await getSitePages(scope);
      setPages(Array.isArray(rows) ? rows : []);
      setFailed(false);
    } catch (e) {
      const status = (e as { status?: number }).status;
      if (status === 404) {
        setUnavailable(true);
      } else {
        setFailed(true);
      }
    }
  }, [scope]);

  useEffect(() => { void reload(); }, [reload]);

  const handleToggle = async (kind: PageKind) => {
    const page = pages.find((p) => p.slug === kind.slug);
    if (!page) {
      toast.error('Page not found. Edit and save it first.');
      return;
    }
    setToggling(kind.slug);
    try {
      const result = await setSitePagePublished(scope, page, !page.published);
      if (isStepUpChallenge(result)) {
        setChallenge(result);
        return;
      }
      toast.success(page.published ? `${kind.label} hidden from public.` : `${kind.label} published.`);
      await reload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Action failed.');
    } finally {
      setToggling(null);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {embedded ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[18px] font-bold">Policies, support and resources</h2>
            <p className="mt-1 text-[13px] text-brand-gray-500">The text and documents behind the public pages.</p>
          </div>
          <Link
            href={SITE_PAGES_ADMIN[scope]}
            className="flex h-[40px] items-center rounded-[8px] bg-brand-blue px-4 text-[13px] font-medium text-white hover:opacity-90"
          >
            Manage website pages
          </Link>
        </div>
      ) : (
        <div>
          <h1 className="text-[26px] font-bold lg:text-[32px]">Website Information</h1>
          <p className="mt-1 text-[14px] text-[#666]">
            Publish clear information for your visitors. Only{' '}
            {scope === 'system' ? 'platform administrators' : 'your church’s administrators'} can update these pages.
          </p>
        </div>
      )}

      {failed && (
        <LoadError message="The publishing status of these pages could not be loaded." onRetry={() => void reload()} />
      )}

      {unavailable && (
        <UnavailableNotice title="Website information is not available yet">
          The platform API running on this server does not include site pages, so they cannot be viewed or edited here.
        </UnavailableNotice>
      )}

      <div className={cn('grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3', embedded && '2xl:grid-cols-5', unavailable && 'hidden')}>
        {PAGE_KINDS.map((kind) => {
          const page = pages.find((p) => p.slug === kind.slug);
          const pub = page?.published ?? false;
          const ready = page?.ready ?? false;
          const busy = toggling === kind.slug;

          return (
            <div
              key={kind.slug}
              className="flex flex-col gap-4 rounded-[16px] border border-[#eee] bg-white p-6"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-[10px] bg-brand-blue/10">
                  <FileText className="size-5 text-brand-blue" />
                </div>
                {ready && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleToggle(kind)}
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
                      <><Eye className="size-3.5" /> Published</>
                    ) : (
                      <><EyeOff className="size-3.5" /> Not public</>
                    )}
                  </button>
                )}
              </div>

              <div>
                <h3 className="text-[16px] font-bold text-[#111]">{kind.label}</h3>
                <p className="mt-1 text-[12px] leading-relaxed text-[#666]">{kind.about}</p>
                <p className="mt-1 text-[12px] text-brand-gray-500">
                  {!page ? 'No content yet' : pub ? 'Public' : ready ? 'Draft / hidden' : 'No content yet'}
                </p>
              </div>

              <div className="mt-auto flex items-center gap-3">
                <Link
                  href={`${SITE_PAGES_ADMIN[scope]}/edit/${kind.slug}`}
                  className="flex h-[36px] flex-1 items-center justify-center rounded-[8px] bg-brand-blue text-[13px] font-medium text-white transition-opacity hover:opacity-90"
                >
                  Edit content
                </Link>
                <a
                  href={kind.publicPath ?? `/${kind.slug}`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex size-[36px] shrink-0 items-center justify-center rounded-[8px] border border-[#eee] text-[#666] transition-colors hover:border-brand-blue hover:text-brand-blue"
                  title="View public page"
                >
                  <ExternalLink className="size-4" />
                </a>
              </div>
            </div>
          );
        })}
      </div>

      {challenge && (
        <StepUpMfaDialog
          challenge={challenge}
          onSuccess={() => { setChallenge(null); void reload(); }}
          onClose={() => setChallenge(null)}
        />
      )}
    </div>
  );
}

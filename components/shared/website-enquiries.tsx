'use client';

import { useCallback, useState } from 'react';
import { Mail } from 'lucide-react';
import { toast } from 'sonner';
import { useStepUp } from '@/components/ministry/use-step-up';
import { formatDate } from '@/components/sermon-admin/content';
import { LoadError } from '@/components/shared/load-error';
import { UnavailableNotice, isUnavailableError } from '@/components/shared/unavailable-notice';
import { api } from '@/lib/api/client';
import { useLoad } from '@/lib/api/use-load';
import { cn } from '@/lib/utils';

type Enquiry = {
  id: string;
  name?: string;
  email?: string;
  subject?: string;
  message?: string;
  createdAt?: string;
  readAt?: string;
};

const BUTTON = 'rounded-[8px] border border-[#ddd] px-3 py-1.5 text-[12px] font-medium disabled:opacity-50';

/** The inbox for the contact form on the signed-in account's public website. */
export function WebsiteEnquiries() {
  const [archived, setArchived] = useState(false);
  const [page, setPage] = useState(0);
  const { runWithStepUp, stepUpDialog } = useStepUp();

  /** Resolves to null when this server does not offer the enquiry inbox. */
  const load = useCallback(
    () =>
      api
        .get<{ content: Enquiry[]; totalPages: number }>(
          `/in-app/communications/website-enquiries?page=${page}&archived=${archived}`
        )
        .catch((err: unknown) => {
          if (isUnavailableError(err)) return null;
          throw err;
        }),
    [page, archived]
  );
  const enquiries = useLoad(load);

  /** Updating an enquiry also marks it as read. */
  const update = async (id: string, archive: boolean) => {
    try {
      await runWithStepUp(
        () => api.patch<unknown>(`/in-app/communications/website-enquiries/${encodeURIComponent(id)}?archived=${archive}`),
        () => enquiries.reload()
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not update the enquiry.');
    }
  };

  const showFolder = (next: boolean) => {
    setArchived(next);
    setPage(0);
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-start gap-4">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-[10px] bg-brand-blue/10">
          <Mail className="size-5 text-brand-blue" />
        </span>
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-brand-gray-500 mb-0.5">
            COMMUNICATION CENTER
          </p>
          <h1 className="text-[26px] font-bold lg:text-[32px]">Website enquiries</h1>
          <p className="mt-1 text-[14px] text-brand-gray-500">
            Messages submitted via the public contact form. Sender details are typed by the visitor and are not verified.
          </p>
        </div>
      </div>

      {enquiries.data === null ? (
        <UnavailableNotice title="Website enquiries are not available">
          The enquiry inbox cannot be opened for this account.
        </UnavailableNotice>
      ) : (
        <div className="rounded-[14px] bg-white p-6">
          <div className="mb-4 flex gap-2">
            {[false, true].map((folder) => (
              <button
                key={String(folder)}
                type="button"
                aria-pressed={archived === folder}
                onClick={() => showFolder(folder)}
                className={cn(BUTTON, archived === folder && 'border-brand-blue bg-brand-blue/10 text-brand-blue')}
              >
                {folder ? 'Archived' : 'Inbox'}
              </button>
            ))}
          </div>

          {enquiries.failed ? (
            <LoadError message="Enquiries could not be loaded." onRetry={enquiries.reload} />
          ) : !enquiries.data ? (
            <p role="status" className="py-10 text-center text-[13px] text-brand-gray-400">Loading…</p>
          ) : enquiries.data.content.length === 0 ? (
            <p className="py-10 text-center text-[13px] text-brand-gray-400">
              {archived ? 'No archived enquiries.' : 'No website enquiries yet.'}
            </p>
          ) : (
            <ul className="flex flex-col gap-3">
              {enquiries.data.content.map((row) => (
                <li key={row.id} className="rounded-[10px] border border-[#f0f0f0] p-4">
                  <p className="text-[11px] text-brand-gray-500">
                    {row.readAt ? 'Read' : 'Unread'} · {formatDate(row.createdAt)}
                  </p>
                  <p className="mt-1 text-[14px] font-semibold">{row.subject || '(no subject)'}</p>
                  <p className="text-[12px] text-brand-gray-500">
                    {row.name || '—'} · {row.email || '—'}
                  </p>
                  <p className="mt-2 whitespace-pre-wrap break-words text-[13px] text-[#333]">{row.message}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {row.email && (
                      <a
                        href={`mailto:${encodeURIComponent(row.email)}?subject=${encodeURIComponent(`Re: ${row.subject ?? ''}`)}`}
                        className={cn(BUTTON, 'no-underline')}
                      >
                        Reply by email
                      </a>
                    )}
                    {!row.readAt && (
                      <button type="button" onClick={() => void update(row.id, archived)} className={BUTTON}>
                        Mark read
                      </button>
                    )}
                    <button type="button" onClick={() => void update(row.id, !archived)} className={BUTTON}>
                      {archived ? 'Restore to inbox' : 'Archive'}
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}

          {enquiries.data && enquiries.data.totalPages > 1 && (
            <div className="mt-4 flex items-center justify-end gap-3 text-[13px]">
              <button type="button" disabled={page === 0} onClick={() => setPage((p) => p - 1)} className={BUTTON}>
                Previous
              </button>
              <span>Page {page + 1} of {enquiries.data.totalPages}</span>
              <button
                type="button"
                disabled={page + 1 >= enquiries.data.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className={BUTTON}
              >
                Next
              </button>
            </div>
          )}
        </div>
      )}
      {stepUpDialog}
    </div>
  );
}

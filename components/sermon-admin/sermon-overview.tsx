'use client';

import { useCallback, useState } from 'react';
import { Button } from '@/components/ui/button';
import { SheetPage } from '@/components/ui/sheet-page';
import { ArrowLeft, Music } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { LoadingCard } from '@/components/ministry-admin/loading-card';
import { ConfirmModal } from '@/components/shared/confirm-modal';
import { LoadError } from '@/components/shared/load-error';
import { deleteTenantSermon, getTenantSeries, getTenantSermonById } from '@/lib/api/tenant';
import { useLoad } from '@/lib/api/use-load';
import { formatDate, publicationStatus, togglePublication } from './content';
import { StatusText } from './shared';

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-2">
      <span className="text-[13px] font-medium text-[#1a1a1a]">{label}</span>
      <span className="text-[12px] text-brand-gray-500">{value}</span>
    </div>
  );
}

/** Sermon Overview slide-over (Figma 139:11237). */
export function SermonOverview({ backTo, id }: { backTo?: string; id?: string } = {}) {
  const router = useRouter();
  const back = backTo ?? '/sermon-admin/sermons';
  const sermon = useLoad(
    useCallback(
      () => (id ? getTenantSermonById(id) : Promise.reject(new Error('No sermon was selected.'))),
      [id]
    )
  );
  const series = useLoad(getTenantSeries);
  const [busy, setBusy] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const record = sermon.data;
  const status = record ? publicationStatus(record) : 'Unknown';

  const seriesTitle = () => {
    if (!record?.seriesId) return '—';
    return series.data?.find((s) => (s.id ?? s.seriesId) === record.seriesId)?.title ?? '—';
  };

  const remove = async (sermonId: string) => {
    setConfirmingDelete(false);
    setBusy(true);
    try {
      await deleteTenantSermon(sermonId);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not delete the sermon.');
      setBusy(false);
      return;
    }
    toast.success('Sermon deleted.');
    router.push(back);
  };

  return (
    <SheetPage
      className="w-full max-w-[665px]!"
      backLink={back}
      title="Sermon overview"
    >
      <div className="flex h-full w-full flex-col gap-6 overflow-y-auto px-6 pt-[64px] pb-10 md:px-[60px]">
        <button
          type="button"
          onClick={() => router.push(back)}
          aria-label="Go back"
          className="w-fit text-black transition-opacity hover:opacity-70"
        >
          <ArrowLeft className="size-6" />
        </button>

        <h1 className="text-page-title text-center">Sermon overview</h1>

        {sermon.failed ? (
          <LoadError message="This sermon could not be loaded." onRetry={id ? sermon.reload : undefined} />
        ) : !record || !id ? (
          <LoadingCard label="Loading sermon…" />
        ) : (
          <>
            <div className="flex items-start justify-between gap-6">
              <div className="flex flex-col gap-4 pt-2">
                <div>
                  <p className="text-[13px] font-medium text-[#1a1a1a]">Sermon Title</p>
                  <p className="text-[12px] text-brand-gray-500">{record.title}</p>
                </div>
                <div>
                  <p className="text-[13px] font-medium text-[#1a1a1a]">Status:</p>
                  <p className="text-[13px]">
                    <StatusText value={status} />
                  </p>
                </div>
              </div>

              <div className="flex w-[150px] flex-col items-center justify-center gap-2 rounded-[10px] bg-[#ece9ff] py-8">
                <Music className="size-9 text-[#1a1a2e]" />
                <p className="text-[11px] text-[#333]">
                  {record.mediaObjectKey ? 'Recording attached' : 'No recording'}
                </p>
              </div>
            </div>

            {series.failed && record.seriesId && (
              <LoadError message="The series name could not be loaded." onRetry={series.reload} />
            )}

            <div className="grid grid-cols-3 gap-3 border-y border-[#ededed] py-4">
              <Meta label="Speaker name:" value={record.speakerName || '—'} />
              <Meta label="Series:" value={seriesTitle()} />
              <Meta label="Date:" value={formatDate(record.sermonDate)} />
            </div>

            {record.mediaUrl && (
              <div className="flex flex-col gap-2">
                <p className="text-[13px] font-medium text-[#1a1a1a]">Recording link</p>
                <div className="break-all rounded-[8px] bg-[#f4f4f4] px-4 py-3.5 text-[12px] text-brand-gray-500">
                  {record.mediaUrl}
                </div>
              </div>
            )}

            <div className="rounded-[8px] border border-[#ededed] p-4">
              <p className="text-[13px] font-medium text-[#1a1a1a]">Description / Summary</p>
              <p className="mt-2 text-[12px] leading-relaxed text-brand-gray-500">
                {record.description || '—'}
              </p>
            </div>

            <div className="flex flex-col gap-3">
              <Button
                size="lg"
                className="h-10 w-full"
                onClick={() => router.push(`${back}/${id}/edit`)}
              >
                Edit Sermon
              </Button>
              {status !== 'Unknown' && (
                <Button
                  size="lg"
                  variant="outline"
                  className="h-10 w-full"
                  disabled={busy}
                  onClick={async () => {
                    setBusy(true);
                    if (await togglePublication('Sermon', id, status)) router.push(back);
                    else setBusy(false);
                  }}
                >
                  {status === 'Published' ? 'Unpublish Sermon' : 'Publish Sermon'}
                </Button>
              )}
              <Button
                size="lg"
                variant="outline"
                className="h-10 w-full border-[#eb0000] text-[#eb0000] hover:bg-[#fff5f5]"
                disabled={busy}
                onClick={() => setConfirmingDelete(true)}
              >
                Delete Sermon
              </Button>
              <ConfirmModal
                open={confirmingDelete}
                title="Delete this sermon?"
                description="The sermon is removed from your library."
                confirmLabel="Delete"
                destructive
                busy={busy}
                onOpenChange={setConfirmingDelete}
                onConfirm={() => void remove(id)}
              />
            </div>
          </>
        )}
      </div>
    </SheetPage>
  );
}

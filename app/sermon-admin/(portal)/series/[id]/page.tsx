'use client';

import { useCallback, useState } from 'react';
import { Button } from '@/components/ui/button';
import { SheetPage } from '@/components/ui/sheet-page';
import { ArrowLeft, BookOpen } from 'lucide-react';
import { useRouter, useParams } from 'next/navigation';
import { LoadingCard } from '@/components/ministry-admin/loading-card';
import { formatDate, publicationStatus, togglePublication } from '@/components/sermon-admin/content';
import { StatusText } from '@/components/sermon-admin/shared';
import { LoadError } from '@/components/shared/load-error';
import { getTenantSeriesById, getTenantSermons } from '@/lib/api/tenant';
import { useLoad } from '@/lib/api/use-load';

const back = '/sermon-admin/series';

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-2">
      <span className="text-[13px] font-medium text-[#1a1a1a]">{label}</span>
      <span className="text-[12px] text-brand-gray-500">{value}</span>
    </div>
  );
}

/** Series detail slide-over — mirrors sermon-overview layout. */
export default function SermonAdminSeriesDetailPage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const series = useLoad(useCallback(() => getTenantSeriesById(id), [id]));
  const sermons = useLoad(getTenantSermons);
  const [busy, setBusy] = useState(false);

  const record = series.data;
  const status = record ? publicationStatus(record) : 'Unknown';
  const sermonCount = sermons.data ? String(sermons.data.filter((s) => s.seriesId === id).length) : '—';

  return (
    <SheetPage className="w-full max-w-[665px]!" backLink={back} title="Series Overview">
      <div className="flex h-full w-full flex-col gap-6 overflow-y-auto px-6 pt-[64px] pb-10 md:px-[60px]">
        <button
          type="button"
          onClick={() => router.push(back)}
          aria-label="Go back"
          className="w-fit text-black transition-opacity hover:opacity-70"
        >
          <ArrowLeft className="size-6" />
        </button>

        <h1 className="text-center text-[24px] font-bold">Series Overview</h1>

        {series.failed ? (
          <LoadError message="This series could not be loaded." onRetry={series.reload} />
        ) : !record ? (
          <LoadingCard label="Loading series…" />
        ) : (
          <>
            <div className="flex items-start justify-between gap-6">
              <div className="flex flex-col gap-4 pt-2">
                <div>
                  <p className="text-[13px] font-medium text-[#1a1a1a]">Series Title</p>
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
                <BookOpen className="size-9 text-[#1a1a2e]" />
              </div>
            </div>

            {sermons.failed && (
              <LoadError message="The sermon count could not be loaded." onRetry={sermons.reload} />
            )}

            <div className="grid grid-cols-2 gap-3 border-y border-[#ededed] py-4">
              <Meta label="Sermon count:" value={sermonCount} />
              <Meta label="Created:" value={formatDate(record.createdAt)} />
            </div>

            <div className="rounded-[8px] border border-[#ededed] p-4">
              <p className="text-[13px] font-medium text-[#1a1a1a]">Description</p>
              <p className="mt-2 text-[12px] leading-relaxed text-brand-gray-500">
                {record.description || '—'}
              </p>
            </div>

            <div className="flex flex-col gap-3">
              <Button
                size="lg"
                className="h-[52px] w-full"
                onClick={() => router.push(`${back}/${id}/edit`)}
              >
                Edit Series
              </Button>
              {status !== 'Unknown' && (
                <Button
                  size="lg"
                  variant="outline"
                  className="h-[52px] w-full"
                  disabled={busy}
                  onClick={async () => {
                    setBusy(true);
                    if (await togglePublication('Series', id, status)) router.push(back);
                    else setBusy(false);
                  }}
                >
                  {status === 'Published' ? 'Unpublish Series' : 'Publish Series'}
                </Button>
              )}
            </div>
          </>
        )}
      </div>
    </SheetPage>
  );
}

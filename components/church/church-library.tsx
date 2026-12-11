'use client';

import * as Dialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { LoadError } from '@/components/shared/load-error';
import { UnavailableNotice, isUnavailableError } from '@/components/shared/unavailable-notice';
import {
  getLiveStreams,
  getSermon,
  getSermonSeries,
  getSermons,
  safeMediaUrl,
  safePlayerUrl,
  type Broadcast,
  type ChurchAudience,
  type Page,
  type Sermon,
  type SermonSeries,
} from '@/lib/api/church';

const BUTTON = 'rounded-[8px] border border-[#ddd] bg-white px-3 py-1.5 text-[13px] font-medium hover:bg-[#f5f5f5] disabled:opacity-50';
const PRIMARY = 'rounded-[8px] bg-brand-blue px-4 py-2 text-[13px] font-medium text-white hover:opacity-90';
const FIELD = 'h-[40px] rounded-[8px] border border-[#ddd] bg-white px-3 text-[13px] outline-none focus:border-brand-blue';

const formatDate = (value?: string) =>
  value ? new Date(value).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : '—';

function Pager({ page, total, onChange }: { page: number; total: number; onChange: (page: number) => void }) {
  if (total <= 1) return null;
  return (
    <div className="flex items-center justify-end gap-3 text-[13px]">
      <button type="button" className={BUTTON} disabled={page === 0} onClick={() => onChange(page - 1)}>Previous</button>
      <span>Page {page + 1} of {total}</span>
      <button type="button" className={BUTTON} disabled={page + 1 >= total} onClick={() => onChange(page + 1)}>Next</button>
    </div>
  );
}

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <Dialog.Root open onOpenChange={(open) => { if (!open) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40" />
        <Dialog.Content className="fixed top-1/2 left-1/2 z-50 max-h-[85vh] w-[94%] max-w-[720px] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-[16px] bg-white p-6">
          <div className="flex items-start justify-between gap-3">
            <Dialog.Title className="text-[18px] font-bold">{title}</Dialog.Title>
            <Dialog.Close aria-label="Close">
              <span className="flex size-8 items-center justify-center rounded-full border border-[#ddd]"><X className="size-4" /></span>
            </Dialog.Close>
          </div>
          <Dialog.Description className="sr-only">{title}</Dialog.Description>
          <div className="mt-4 flex flex-col gap-3 text-[13px]">{children}</div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function Heading({ title, description }: { title: string; description: string }) {
  return (
    <div>
      <h1 className="text-[26px] font-bold lg:text-[32px]">{title}</h1>
      <p className="mt-1 text-[14px] text-brand-gray-500">{description}</p>
    </div>
  );
}

const CARD = 'flex flex-col gap-2 rounded-[14px] bg-white p-5';

export function SermonLibrary({ audience = 'member' }: { audience?: ChurchAudience }) {
  const [page, setPage] = useState(0);
  const [seriesId, setSeriesId] = useState('');
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const [series, setSeries] = useState<SermonSeries[]>([]);
  const [loaded, setLoaded] = useState<{ key: string; data: Page<Sermon> } | null>(null);
  const [unavailable, setUnavailable] = useState(false);
  const [failedKey, setFailedKey] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [selected, setSelected] = useState<Sermon | null>(null);
  const [playbackFailed, setPlaybackFailed] = useState(false);

  useEffect(() => {
    getSermonSeries(audience).then(setSeries).catch(() => setSeries([]));
  }, [audience]);

  const sermonKey = `${page}|${seriesId}|${search}`;
  const sermons = loaded?.key === sermonKey ? loaded.data : null;
  const failed = failedKey === sermonKey;

  useEffect(() => {
    let live = true;
    getSermons(audience, { page, seriesId, search })
      .then((data) => { if (live) setLoaded({ key: sermonKey, data }); })
      .catch((e: unknown) => {
        if (!live) return;
        if (isUnavailableError(e)) setUnavailable(true);
        else setFailedKey(sermonKey);
      });
    return () => { live = false; };
  }, [audience, page, seriesId, search, sermonKey, attempt]);

  async function open(sermon: Sermon) {
    try {
      setPlaybackFailed(false);
      setSelected(await getSermon(audience, sermon.id));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'This message is unavailable.');
    }
  }

  const media = safeMediaUrl(selected?.mediaUrl);
  const poster = safeMediaUrl(selected?.thumbnailUrl);
  const notes = safeMediaUrl(selected?.notesUrl);
  const items = sermons?.content ?? [];

  return (
    <div className="flex flex-col gap-5">
      {audience !== 'public' && <Heading title="Sermons" description="Watch or listen to messages published by your church." />}

      {unavailable && (
        <UnavailableNotice title="Sermons are not available yet">
          Your church has not made its sermon library available yet.
        </UnavailableNotice>
      )}

      {!unavailable && (
        <form
          className="flex flex-wrap items-end gap-3"
          onSubmit={(e) => { e.preventDefault(); setSearch(query); setPage(0); }}
        >
          <label className="flex flex-col gap-1.5 text-[12px] font-medium text-[#333]">
            Find a message
            <input type="search" maxLength={100} placeholder="Title or speaker" value={query}
              onChange={(e) => setQuery(e.target.value)} className={FIELD} />
          </label>
          <label className="flex flex-col gap-1.5 text-[12px] font-medium text-[#333]">
            Teaching series
            <select value={seriesId} onChange={(e) => { setSeriesId(e.target.value); setPage(0); }} className={FIELD}>
              <option value="">All series</option>
              {series.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
            </select>
          </label>
          <button type="submit" className={PRIMARY}>Search</button>
        </form>
      )}

      {failed && (
        <LoadError
          message="Messages could not be loaded."
          onRetry={() => { setFailedKey(''); setAttempt((n) => n + 1); }}
        />
      )}
      {!sermons && !unavailable && !failed && <p role="status" className="text-[13px] text-brand-gray-400">Loading messages…</p>}
      {sermons && !unavailable && items.length === 0 && (
        <p className="rounded-[14px] bg-white p-8 text-center text-[13px] text-brand-gray-500">
          {search || seriesId ? 'No messages match your search.' : 'No messages have been published yet.'}
        </p>
      )}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {items.map((sermon) => (
          <article key={sermon.id} className={CARD}>
            <span className="text-[11px] font-semibold uppercase tracking-wide text-brand-gray-500">
              {sermon.series || 'Church teaching'} · {formatDate(sermon.sermonDate)}
            </span>
            <h2 className="text-[16px] font-bold">{sermon.title}</h2>
            <p className="text-[13px] text-brand-gray-500">
              {[sermon.speakerName, sermon.campus].filter(Boolean).join(' · ')}
            </p>
            {sermon.description && <p className="line-clamp-3 text-[13px]">{sermon.description}</p>}
            <div className="mt-auto pt-2">
              <button type="button" className={PRIMARY} onClick={() => void open(sermon)}>
                {sermon.mediaType === 'audio' ? 'Listen' : 'Watch'}
              </button>
            </div>
          </article>
        ))}
      </div>
      <Pager page={page} total={sermons?.totalPages ?? 0} onChange={setPage} />

      {selected && (
        <Modal title={selected.title} onClose={() => setSelected(null)}>
          {media ? (
            selected.mediaType === 'audio' ? (
              <audio controls src={media} preload="metadata" onError={() => setPlaybackFailed(true)} className="w-full" />
            ) : (
              <video controls playsInline src={media} poster={poster} preload="metadata"
                onError={() => setPlaybackFailed(true)} className="w-full rounded-[10px] bg-black" />
            )
          ) : (
            <p className="text-brand-gray-500">The recording is not available for this message.</p>
          )}
          {playbackFailed && (
            <p role="alert" className="text-[#e53e3e]">
              The recording could not load. Close this message and open it again to refresh its access link.
            </p>
          )}
          <p className="text-brand-gray-500">
            {[selected.speakerName, formatDate(selected.sermonDate)].filter(Boolean).join(' · ')}
          </p>
          {selected.scriptureReference && <p className="font-medium">{selected.scriptureReference}</p>}
          {selected.description && <p className="whitespace-pre-line">{selected.description}</p>}
          {notes && (
            <a href={notes} target="_blank" rel="noopener noreferrer" className={`${BUTTON} w-fit no-underline`}>
              Open message notes
            </a>
          )}
        </Modal>
      )}
    </div>
  );
}

const STREAM_LABEL: Record<string, string> = { LIVE: 'Live service', ENDED: 'Replay', SCHEDULED: 'Upcoming service' };

export function LiveServices({ audience = 'member' }: { audience?: ChurchAudience }) {
  const [page, setPage] = useState(0);
  const [loaded, setLoaded] = useState<{ page: number; data: Page<Broadcast> } | null>(null);
  const [unavailable, setUnavailable] = useState(false);
  const [failedPage, setFailedPage] = useState<number | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [watching, setWatching] = useState<Broadcast | null>(null);

  const streams = loaded?.page === page ? loaded.data : null;
  const failed = failedPage === page;

  useEffect(() => {
    let live = true;
    getLiveStreams(audience, page)
      .then((data) => { if (live) setLoaded({ page, data }); })
      .catch((e: unknown) => {
        if (!live) return;
        if (isUnavailableError(e)) setUnavailable(true);
        else setFailedPage(page);
      });
    return () => { live = false; };
  }, [audience, page, attempt]);

  const items = streams?.content ?? [];
  const player = watching ? safePlayerUrl(watching.playerUrl) : undefined;

  return (
    <div className="flex flex-col gap-5">
      {audience !== 'public' && <Heading title="Live services" description="Join a live service, find the next broadcast or revisit a replay." />}

      {unavailable && (
        <UnavailableNotice title="Live services are not available yet">
          Your church has not made live services available yet.
        </UnavailableNotice>
      )}
      {failed && (
        <LoadError
          message="Live services could not be loaded."
          onRetry={() => { setFailedPage(null); setAttempt((n) => n + 1); }}
        />
      )}
      {!streams && !unavailable && !failed && <p role="status" className="text-[13px] text-brand-gray-400">Loading live services…</p>}
      {streams && !unavailable && items.length === 0 && (
        <p className="rounded-[14px] bg-white p-8 text-center text-[13px] text-brand-gray-500">
          No broadcasts have been published yet.
        </p>
      )}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {items.map((stream) => (
          <article key={stream.id} className={CARD}>
            <span className="text-[11px] font-semibold uppercase tracking-wide text-brand-gray-500">
              {STREAM_LABEL[stream.status] ?? stream.status.replaceAll('_', ' ')} · {formatDate(stream.startAt)}
            </span>
            <h2 className="text-[16px] font-bold">{stream.title}</h2>
            {stream.description && <p className="line-clamp-3 text-[13px]">{stream.description}</p>}
            <div className="mt-auto pt-2">
              <button type="button" className={PRIMARY} onClick={() => setWatching(stream)}>
                {stream.status === 'SCHEDULED' ? 'View broadcast' : 'Watch service'}
              </button>
            </div>
          </article>
        ))}
      </div>
      <Pager page={page} total={streams?.totalPages ?? 0} onChange={setPage} />

      {watching && (
        <Modal title={watching.title} onClose={() => setWatching(null)}>
          <p className="text-brand-gray-500">
            {formatDate(watching.startAt)} · {watching.status.replaceAll('_', ' ')}
          </p>
          {watching.status === 'SCHEDULED' && (
            <p role="status" className="rounded-[8px] bg-[#fff8e6] p-3">
              This broadcast is scheduled. The player shows the service once the church starts it.
            </p>
          )}
          {player ? (
            <iframe
              src={player}
              title={watching.title}
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
              className="aspect-video w-full rounded-[10px]"
            />
          ) : (
            <p className="text-brand-gray-500">The church has not published a supported player link for this broadcast yet.</p>
          )}
          {watching.description && <p className="whitespace-pre-line">{watching.description}</p>}
        </Modal>
      )}
    </div>
  );
}

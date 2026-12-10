/**
 * Member church content — sermons, teaching series and live services.
 *
 * Backend:
 *   GET /member/church/sermons
 *   GET /member/church/sermons/{id}
 *   GET /member/church/series
 *   GET /member/church/live-streams
 */

import { api } from './client';

export type Page<T> = { content: T[]; totalPages: number; totalElements?: number };

export type Sermon = {
  id: string;
  title: string;
  description?: string;
  speakerName?: string;
  scriptureReference?: string;
  sermonDate: string;
  campus?: string;
  series?: string;
  mediaUrl?: string;
  mediaType?: string;
  notesUrl?: string;
  thumbnailUrl?: string;
};

export type Broadcast = {
  id: string;
  title: string;
  description?: string;
  playerUrl: string;
  startAt: string;
  endAt?: string;
  status: string;
  visibility: string;
};

export type SermonSeries = { id: string; title: string };

export type SermonQuery = { page: number; seriesId: string; search: string };

/** GET /member/church/sermons */
export const getMemberSermons = ({ page, seriesId, search }: SermonQuery) =>
  api.get<Page<Sermon>>(
    `/member/church/sermons?page=${page}&seriesId=${encodeURIComponent(seriesId)}&search=${encodeURIComponent(search)}`
  );

/** GET /member/church/sermons/{id} — the detail response carries a fresh media access link. */
export const getMemberSermon = (id: string) =>
  api.get<Sermon>(`/member/church/sermons/${encodeURIComponent(id)}`);

/** GET /member/church/series */
export const getMemberSeries = () => api.get<SermonSeries[]>('/member/church/series');

/** GET /member/church/live-streams */
export const getMemberLiveStreams = (page: number) =>
  api.get<Page<Broadcast>>(`/member/church/live-streams?page=${page}`);

/** Accepts only http(s) addresses so a stored link cannot run script when opened. */
export function safeMediaUrl(value?: string): string | undefined {
  if (!value) return undefined;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : undefined;
  } catch {
    return undefined;
  }
}

/** Accepts only the embed addresses of the supported video providers. */
export function safePlayerUrl(value: string): string | undefined {
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.username || url.password || url.port) return undefined;
    const youtube = url.hostname === 'www.youtube-nocookie.com' && /^\/embed\/[A-Za-z0-9_-]{11}$/.test(url.pathname);
    const vimeo = url.hostname === 'player.vimeo.com' && /^\/video\/\d+$/.test(url.pathname);
    const vimeoEvent = url.hostname === 'vimeo.com' && /^\/event\/\d+\/embed$/.test(url.pathname);
    return youtube || vimeo || vimeoEvent ? url.origin + url.pathname : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Church content — sermons, teaching series, live services and public events.
 * Members read it under /member/church and visitors under /public/pages/church.
 *
 * Backend:
 *   GET /{member/church|public/pages/church}/sermons
 *   GET /{member/church|public/pages/church}/sermons/{id}
 *   GET /{member/church|public/pages/church}/series
 *   GET /{member/church|public/pages/church}/live-streams
 *   GET /public/pages/events/upcoming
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

export type ChurchAudience = 'member' | 'public';

const BASE: Record<ChurchAudience, string> = {
  member: '/member/church',
  public: '/public/pages/church',
};

export const getSermons = (audience: ChurchAudience, { page, seriesId, search }: SermonQuery) =>
  api.get<Page<Sermon>>(
    `${BASE[audience]}/sermons?page=${page}&seriesId=${encodeURIComponent(seriesId)}&search=${encodeURIComponent(search)}`
  );

/** The detail response carries a fresh media access link. */
export const getSermon = (audience: ChurchAudience, id: string) =>
  api.get<Sermon>(`${BASE[audience]}/sermons/${encodeURIComponent(id)}`);

export const getSermonSeries = (audience: ChurchAudience) =>
  api.get<SermonSeries[]>(`${BASE[audience]}/series`);

export const getLiveStreams = (audience: ChurchAudience, page: number) =>
  api.get<Page<Broadcast>>(`${BASE[audience]}/live-streams?page=${page}`);

export type ChurchEvent = {
  id: string;
  title: string;
  description?: string;
  eventType: string;
  startAt: string;
  endAt?: string;
  location?: string;
  campusName?: string;
  registrationRequired: boolean;
};

export const PUBLIC_EVENTS_PAGE_SIZE = 12;

/** GET /public/pages/events/upcoming */
export const getPublicChurchEvents = (page: number) =>
  api.get<ChurchEvent[]>(`/public/pages/events/upcoming?page=${page}&size=${PUBLIC_EVENTS_PAGE_SIZE}`);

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

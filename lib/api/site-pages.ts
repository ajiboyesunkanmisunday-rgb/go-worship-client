/**
 * The Terms, Privacy, Support and resource pages of a website: the platform's
 * (/system/site-pages) or a church's own (/tenant/site-pages).
 */

import { api } from './client';

export type SitePageScope = 'system' | 'tenant';

export type SitePageView = {
  slug: string;
  title: string;
  body: string;
  mode: 'TEXT' | 'DOCUMENT';
  published: boolean;
  ready: boolean;
  fileName?: string;
  contentType?: string;
  fileUrl?: string;
  revision: number;
  updatedAt?: string;
  downloadUrl?: string;
  textDownloadUrl?: string;
};

export type SitePageUpdatePayload = {
  title: string;
  body: string;
  mode: 'TEXT' | 'DOCUMENT';
  published: boolean;
  uploadId?: string | null;
  expectedRevision: number;
};

/** Where each scope manages its pages in this app. */
export const SITE_PAGES_ADMIN: Record<SitePageScope, string> = {
  system: '/system/site-pages',
  tenant: '/ministry/site-pages',
};

/** GET /{scope}/site-pages */
export const getSitePages = (scope: SitePageScope) => api.get<SitePageView[]>(`/${scope}/site-pages`);

/** PUT /{scope}/site-pages/{slug} */
export const updateSitePage = (scope: SitePageScope, slug: string, payload: SitePageUpdatePayload) =>
  api.put<SitePageView>(`/${scope}/site-pages/${encodeURIComponent(slug)}`, payload);

/** Publish or hide a page, keeping its saved title and content. */
export const setSitePagePublished = (scope: SitePageScope, page: SitePageView, published: boolean) =>
  updateSitePage(scope, page.slug, {
    title: page.title,
    body: page.mode === 'TEXT' ? page.body : '',
    mode: page.mode,
    published,
    uploadId: null,
    expectedRevision: page.revision,
  });

/** POST /{scope}/site-pages/{slug}/uploads */
export const uploadSitePageDocument = (scope: SitePageScope, slug: string, file: File) => {
  const data = new FormData();
  data.append('file', file);
  return api.post<{ uploadId: string; fileName: string; contentType: string; extractedText: string }>(
    `/${scope}/site-pages/${encodeURIComponent(slug)}/uploads`,
    data
  );
};

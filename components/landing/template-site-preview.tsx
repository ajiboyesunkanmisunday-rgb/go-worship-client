'use client';

import { api } from '@/lib/api/client';
import { siteContextFrom, type SiteContext } from '@/lib/api/site-context';
import { siteContextType } from '@/lib/api/site-context-type';
import type { TemplateAudience } from '@/lib/api/template-design';
import { headingPages, PAGE_HEADINGS, type PageKey } from '@/lib/site-text';
import { ChurchLandingPage } from './church-landing-page';
import { PublicPageFrame } from './public-page-frame';
import { SystemLandingPage } from './system-landing-page';
import { TemplatePageArticle } from './template-page-article';

type R = Record<string, unknown>;

const object = (value: unknown): R =>
  value && typeof value === 'object' && !Array.isArray(value) ? (value as R) : {};

/** The public details of the website this administrator is signed in on. */
export const getPublicSite = () => api.get<unknown>('/public/site?templateType=WEB');

/** The pages a template brings with it, besides the home page. */
export function templatePageList(content: unknown): { slug: string; title: string }[] {
  return Object.entries(object(object(object(content).views).pages)).flatMap(([slug, page]) => {
    const { title } = object(page);
    return typeof title === 'string' && title ? [{ slug, title }] : [];
  });
}

/** Marks a preview page as one of the pages whose banner a template words. */
const BANNER = '@';

/** Every page the editor can preview: the template's own, then those it only words the banner of. */
export function editablePageList(content: unknown, audience: TemplateAudience): { slug: string; title: string }[] {
  return [
    ...templatePageList(content),
    ...headingPages(audience).map((page) => ({ slug: BANNER + page, title: PAGE_HEADINGS[page].name })),
  ];
}

/**
 * The website as it would be with this template: the account's own name, logo
 * and contact details around the template's wording and design.
 */
export function previewContext(site: unknown, content: unknown, audience: TemplateAudience): SiteContext {
  const reply = object(object(site).data ?? site);
  const contextType = audience === 'platform' ? 'SYSTEM_OWNER' : 'TENANT';
  // Details from another kind of website would put the wrong name on the page.
  const own =
    siteContextType(reply) === contextType
      ? reply
      : { brand: { organizationName: audience === 'platform' ? 'Go Worship' : 'Your church' } };
  return siteContextFrom({ ...own, contextType, siteTemplate: { content } }, { inlinePhotos: true });
}

/** One page of the website: the home page when `page` is empty. */
export function TemplateSitePreview({ context, page }: { context: SiteContext; page: string }) {
  if (page.startsWith(BANNER)) {
    return (
      <PublicPageFrame context={context} page={page.slice(BANNER.length) as PageKey}>
        <p className="py-10 text-center text-[15px] text-[#666]">The page&apos;s own content appears here.</p>
      </PublicPageFrame>
    );
  }
  const article = context.pages?.find((p) => p.slug === page);
  if (article) return <TemplatePageArticle context={context} page={article} />;
  return context.contextType === 'SYSTEM_OWNER' ? (
    <SystemLandingPage context={context} />
  ) : (
    <ChurchLandingPage context={context} />
  );
}

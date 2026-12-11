import { api } from './client';
import { getSystemSiteTemplateContent } from './system';
import { getSiteTemplateContent, siteTemplateForm, type SiteTemplateContent } from './tenant';
import type { TemplateAudience } from './template-design';
import type { textDraft } from '../template-text';

export const getTemplateContent = (audience: TemplateAudience, templateId: string) =>
  (audience === 'platform'
    ? getSystemSiteTemplateContent(templateId)
    : getSiteTemplateContent(templateId)) as Promise<Record<string, unknown>>;

/** Saves edited wording: PUT on a draft, or POST of a new version of a published template. */
export function saveTemplateDraft(
  audience: TemplateAudience,
  templateId: string,
  draft: ReturnType<typeof textDraft>
) {
  const base = audience === 'platform' ? '/system/site-templates' : '/tenant/site-templates';
  const form = siteTemplateForm(draft.metadata, draft.content as SiteTemplateContent);
  return draft.isNewVersion
    ? api.post<unknown>(base, form)
    : api.put<unknown>(`${base}/${encodeURIComponent(templateId)}`, form);
}

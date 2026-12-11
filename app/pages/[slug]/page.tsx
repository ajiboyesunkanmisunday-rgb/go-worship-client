import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { PublicPageShell } from '@/components/church/public-page-shell';
import { TemplatePageArticle } from '@/components/landing/template-page-article';
import { fetchSiteContext } from '@/lib/api/bootstrap';
import { resolveUpstreamFromHeaders } from '@/lib/api/server';

/** A page whose text comes from the active website template. */
export default async function TemplatePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const context = await fetchSiteContext(resolveUpstreamFromHeaders(await headers()));
  const page = context?.pages?.find((p) => p.slug === slug);
  if (!page) notFound();

  return (
    <PublicPageShell>
      <TemplatePageArticle page={page} />
    </PublicPageShell>
  );
}

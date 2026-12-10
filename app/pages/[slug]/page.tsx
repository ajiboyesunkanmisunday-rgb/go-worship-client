import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { PublicPageShell } from '@/components/church/public-page-shell';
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
      <article className="max-w-3xl">
        <h1 className="text-[32px] font-bold leading-tight text-[#111] lg:text-[40px]">{page.title}</h1>
        {page.description && <p className="mt-4 text-[17px] text-[#555]">{page.description}</p>}
        {page.paragraphs.map((paragraph) => (
          <p key={paragraph} className="mt-6 text-[15px] leading-relaxed text-[#333]">
            {paragraph}
          </p>
        ))}
      </article>
    </PublicPageShell>
  );
}

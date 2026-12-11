import Link from 'next/link';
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
        {page.actions.length > 0 && (
          <div className="mt-10 flex flex-wrap gap-3">
            {page.actions.map((action) => (
              <Link
                key={`${action.route} ${action.label}`}
                href={action.route}
                className="inline-flex h-12 items-center rounded-full border border-brand-blue/40 px-6 text-[15px] font-semibold text-brand-blue transition-colors hover:bg-brand-blue/5"
              >
                {action.label}
              </Link>
            ))}
          </div>
        )}
      </article>
    </PublicPageShell>
  );
}

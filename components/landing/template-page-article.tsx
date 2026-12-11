import Link from 'next/link';
import type { SiteTemplatePage } from '@/lib/api/site-context';

/** The body of a page whose text comes from a website template. */
export function TemplatePageArticle({ page }: { page: SiteTemplatePage }) {
  return (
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
  );
}

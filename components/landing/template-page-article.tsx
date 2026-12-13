import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import type { SiteContext, SiteTemplatePage } from '@/lib/api/site-context';
import { siteWords } from '@/lib/site-text';
import { cn } from '@/lib/utils';
import { ArchedPhoto, headingFont, Kicker, lift } from './page-design';
import { PublicPageFrame } from './public-page-frame';

/** A page whose text comes from a website template. */
export function TemplatePageArticle({ context, page }: { context: SiteContext; page: SiteTemplatePage }) {
  const pages = context.pages ?? [];
  const position = pages.findIndex((p) => p.slug === page.slug);
  const { hero, detail } = context.photos ?? {};
  // Neighbouring pages swap the two pictures, so they do not all look alike.
  const [banner, picture] = position % 2 === 0 ? [hero, detail ?? hero] : [detail ?? hero, hero];
  const others = pages.filter((p) => p.slug !== page.slug);
  const [lead, ...rest] = page.paragraphs;
  const say = siteWords(context.siteText, context.branding?.organizationName ?? context.displayName ?? '');

  return (
    <PublicPageFrame
      context={context}
      heading={{
        eyebrow: context.branding?.organizationName ?? context.displayName,
        title: page.title,
        description: page.description,
        photo: banner,
      }}
      invite
    >
      <div className="@container">
        <div className={cn('grid items-start gap-14', picture && '@3xl:grid-cols-[7fr_5fr] @3xl:gap-20')}>
          <article>
            {lead && (
              <p className="text-[24px] leading-[1.45] text-[color:var(--site-heading,#1c1a1f)] @3xl:text-[30px]" style={headingFont}>
                {lead}
              </p>
            )}
            {rest.length > 0 && (
              <div className="mt-9 flex flex-col gap-4">
                {rest.map((paragraph) => (
                  <p
                    key={paragraph}
                    className={cn(
                      'border-l-4 border-(--tpl-accent) bg-[var(--site-surface,#fff)] py-6 pl-6 pr-7 text-[16px] leading-relaxed text-[color:var(--site-text,#46414c)] rounded-r-(--tpl-radius)',
                      lift
                    )}
                  >
                    {paragraph}
                  </p>
                ))}
              </div>
            )}
            {page.actions.length > 0 && (
              <div className="mt-10 flex flex-wrap gap-3">
                {page.actions.map((action) => (
                  <Link
                    key={`${action.route} ${action.label}`}
                    href={action.route}
                    className={cn(
                      'inline-flex h-12 items-center gap-2 rounded-full border border-(--tpl-primary) px-6 text-[15px] font-semibold transition-transform hover:-translate-y-0.5',
                      action.route === '/' ? 'text-(--tpl-primary)' : 'bg-(--tpl-primary) text-white'
                    )}
                  >
                    {action.label}
                  </Link>
                ))}
              </div>
            )}
          </article>
          {picture && <ArchedPhoto src={picture} />}
        </div>

        {others.length > 0 && (
          <nav aria-label="More pages" className="mt-20 border-t border-black/10 pt-14">
            <Kicker>{say('pages.moreTitle')}</Kicker>
            <ul className="mt-8 grid gap-5 @xl:grid-cols-2 @4xl:grid-cols-3">
              {others.map((other, i) => (
                <li key={other.slug}>
                  <Link
                    href={`/pages/${other.slug}`}
                    className={cn(
                      'group flex h-full min-h-[190px] flex-col p-7 transition-transform hover:-translate-y-1 rounded-(--tpl-radius)',
                      i === 0 ? 'site-on-colour bg-(--tpl-primary) text-white' : 'bg-[var(--site-surface,#fff)] text-[color:var(--site-heading,#1c1a1f)]',
                      lift
                    )}
                  >
                    <span className="text-[23px] leading-snug" style={headingFont}>
                      {other.title}
                    </span>
                    {other.description && (
                      <span className={cn('mt-2 text-[14px] leading-relaxed', i === 0 ? 'text-white/80' : 'text-[color:var(--site-text,#625c68)]')}>
                        {other.description}
                      </span>
                    )}
                    <ArrowRight
                      aria-hidden="true"
                      className={cn(
                        'mt-auto size-5 self-end transition-transform group-hover:translate-x-1',
                        i === 0 ? 'text-(--tpl-accent)' : 'text-(--tpl-primary)'
                      )}
                    />
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </div>
    </PublicPageFrame>
  );
}

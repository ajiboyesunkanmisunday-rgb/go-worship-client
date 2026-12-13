import Link from 'next/link';
import { ArrowRight, ChevronDown } from 'lucide-react';
import type { TemplatePhotos } from '@/lib/api/site-photos';
import type { LandingContent, TemplateLayout } from '@/lib/api/template-design';
import { cn } from '@/lib/utils';
import { HorizonSections } from './horizon-sections';

function Eyebrow({ colour, children }: { colour: string; children: React.ReactNode }) {
  return (
    <span
      className="inline-block rounded-full px-4 py-1.5 text-[13px] font-semibold"
      style={{ background: `${colour}12`, color: colour }}
    >
      {children}
    </span>
  );
}

const heading = 'mt-4 text-[28px] font-extrabold text-[color:var(--site-heading,#111)] sm:text-[36px] lg:text-[44px]';

/** The template's sections of text and cards, then its questions and answers. */
export function LandingSections({
  content,
  primary,
  layout,
  photos,
}: {
  content: LandingContent;
  primary: string;
  layout?: TemplateLayout;
  photos?: TemplatePhotos;
}) {
  if (layout === 'horizon') return <HorizonSections content={content} photos={photos} />;

  return (
    <>
      {content.sections.map((section, i) => (
        <section key={section.title} className={cn('px-6 py-14 sm:py-24', i % 2 === 1 && 'bg-[var(--tpl-band,#fafbff)]')}>
          <div className="mx-auto max-w-6xl">
            <div className="mx-auto max-w-3xl text-center">
              {section.eyebrow && <Eyebrow colour={primary}>{section.eyebrow}</Eyebrow>}
              <h2 className={heading}>{section.title}</h2>
              {section.paragraphs.map((paragraph) => (
                <p key={paragraph} className="mt-4 text-[16px] leading-relaxed text-[color:var(--site-text,#666)]">
                  {paragraph}
                </p>
              ))}
            </div>
            {section.cards.length > 0 && (
              <ul className="mt-10 flex flex-wrap justify-center gap-6">
                {section.cards.map((card) => (
                  <li
                    key={card.title}
                    className="flex w-full flex-col rounded-2xl border border-[#eee] bg-[var(--site-surface,#fff)] p-7 shadow-sm md:w-[calc(33.333%-1rem)]"
                  >
                    <h3 className="text-[17px] font-bold text-[color:var(--site-heading,#111)]">{card.title}</h3>
                    <p className="mt-2 flex-1 text-[14px] leading-relaxed text-[color:var(--site-text,#666)]">{card.description}</p>
                    {card.link && (
                      <Link
                        href={card.link.route}
                        className="mt-5 inline-flex items-center gap-1.5 text-[14px] font-semibold hover:underline"
                        style={{ color: primary }}
                      >
                        {card.link.label}
                        <ArrowRight aria-hidden="true" className="size-4" />
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            )}
            {section.actions.length > 0 && (
              <div className="mt-10 flex flex-wrap justify-center gap-3">
                {section.actions.map((action) => (
                  <Link
                    key={`${action.route} ${action.label}`}
                    href={action.route}
                    className="inline-flex h-12 items-center rounded-full border px-6 text-[15px] font-semibold transition-opacity hover:opacity-80"
                    style={{ color: primary, borderColor: `${primary}66` }}
                  >
                    {action.label}
                  </Link>
                ))}
              </div>
            )}
          </div>
        </section>
      ))}

      {content.faqs.length > 0 && (
        <section className="px-6 py-14 sm:py-24">
          <div className="mx-auto max-w-3xl">
            {content.faqTitle && <h2 className={cn(heading, 'mb-10 mt-0 text-center')}>{content.faqTitle}</h2>}
            {content.faqs.map((faq) => (
              <details key={faq.question} className="group mb-3 rounded-2xl border border-[#eee] bg-[var(--site-surface,#fff)] px-6 py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[16px] font-bold text-[color:var(--site-heading,#111)]">
                  {faq.question}
                  <ChevronDown aria-hidden="true" className="size-5 shrink-0 transition-transform group-open:rotate-180" />
                </summary>
                <p className="mt-3 text-[14px] leading-relaxed text-[color:var(--site-text,#666)]">{faq.answer}</p>
              </details>
            ))}
          </div>
        </section>
      )}
    </>
  );
}

/** The closing invitation at the foot of a home page. */
export function NextSteps({
  nextSteps,
  primary,
  accent,
}: {
  nextSteps: { eyebrow?: string; title?: string; description?: string; actions?: { label: string; route: string }[] };
  primary: string;
  accent: string;
}) {
  return (
    <section className="px-6 py-14 sm:py-24">
      <div
        className="site-on-colour relative mx-auto max-w-4xl overflow-hidden rounded-3xl px-8 py-16 text-center lg:px-16"
        style={{
          background: `linear-gradient(140deg, color-mix(in srgb, ${primary} 60%, black) 0%, ${primary} 100%)`,
        }}
      >
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -right-16 -top-16 size-64 rounded-full bg-white/10" />
          <div className="absolute -bottom-10 -left-10 size-48 rounded-full bg-white/10" />
        </div>
        <div className="relative">
          {nextSteps.eyebrow && (
            <span style={{ color: accent }} className="text-[13px] font-semibold uppercase tracking-widest">
              {nextSteps.eyebrow}
            </span>
          )}
          {nextSteps.title && (
            <h2 className="mt-3 text-[26px] font-extrabold text-white sm:text-[32px] lg:text-[40px]">
              {nextSteps.title}
            </h2>
          )}
          {nextSteps.description && <p className="mt-4 text-[16px] text-white/75">{nextSteps.description}</p>}
          {nextSteps.actions && nextSteps.actions.length > 0 && (
            <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
              {nextSteps.actions.map((action, i) => (
                <Link
                  key={`${action.route} ${action.label}`}
                  href={action.route}
                  className={cn(
                    'flex h-[52px] items-center gap-2 rounded-full px-8 text-[15px] font-bold transition-opacity hover:opacity-90',
                    i === 0 ? 'bg-white' : 'border-2 border-white/40 text-white hover:border-white hover:bg-white/10'
                  )}
                  style={i === 0 ? { color: primary } : undefined}
                >
                  {action.label}
                  {i === 0 && <ArrowRight className="size-4" />}
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

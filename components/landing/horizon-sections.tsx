import type { ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Plus } from 'lucide-react';
import type { TemplatePhotos } from '@/lib/api/site-photos';
import type { LandingContent, TemplateText } from '@/lib/api/template-design';
import type { WordKey } from '@/lib/site-text';
import { cn } from '@/lib/utils';
import { accentInk, accentOnDark, ArchedPhoto, headingFont, Kicker, lift, shade, veil } from './page-design';

/*
 * The "horizon" template layout: a photograph filling the first screen, the
 * features beside a picture in an arched frame, then sections that alternate
 * between large tiles and a story on a dark ground.
 */

const number = (index: number) => String(index + 1).padStart(2, '0');

export function HorizonHero({
  text,
  title,
  tagline,
  actions,
  logo,
  photos,
  fullHeight,
}: {
  text: TemplateText;
  title: ReactNode;
  tagline?: string;
  actions?: ReactNode;
  logo?: ReactNode;
  photos?: TemplatePhotos;
  fullHeight?: boolean;
}) {
  const highlights = text.features.slice(0, 4);

  return (
    <div className="@container">
      <section
        className={cn(
          'site-on-colour relative isolate flex flex-col justify-end overflow-hidden px-6 pb-10 pt-32 text-left text-white @3xl:px-12 @3xl:pb-14',
          fullHeight ? 'min-h-screen' : 'min-h-[640px]'
        )}
        style={{ background: shade }}
      >
        {photos?.hero && (
          <Image
            src={photos.hero}
            alt=""
            fill
            unoptimized
            className="-z-20 object-cover object-[center_30%] motion-safe:animate-[hero-drift_18s_ease-out_both]"
          />
        )}
        {/* Darkens the top for the menu and the lower left for the words, whatever the photograph. */}
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10"
          style={{
            background: [
              `linear-gradient(to bottom, ${veil(70)} 0%, transparent 24%)`,
              `linear-gradient(to top, ${veil(96)} 0%, ${veil(82)} 52%, ${veil(8)} 82%)`,
              `linear-gradient(to right, ${veil(55)} 0%, transparent 65%)`,
            ].join(', '),
          }}
        />

        <div className="mx-auto w-full max-w-6xl">
          {logo}
          {text.eyebrow && (
            <Kicker onDark>{text.eyebrow}</Kicker>
          )}
          <h1
            className="mt-5 max-w-[16ch] text-balance text-[42px] font-medium leading-[1.04] tracking-tight @lg:text-[58px] @3xl:text-[84px]"
            style={{ fontFamily: 'var(--tpl-font)' }}
          >
            {title}
          </h1>
          {text.description && (
            <p className="mt-6 max-w-xl text-[17px] leading-relaxed text-white/85 @3xl:text-[19px]">
              {text.description}
            </p>
          )}
          {tagline && <p className="mt-3 text-[15px] italic text-white/70">{tagline}</p>}
          {actions && <div className="mt-9 flex flex-wrap gap-4">{actions}</div>}

          {highlights.length > 0 && (
            <ul
              aria-hidden="true"
              className="mt-14 hidden grid-cols-4 gap-px overflow-hidden border border-white/15 bg-white/15 @3xl:grid rounded-(--tpl-radius)"
            >
              {highlights.map((feature, i) => (
                <li key={feature.title} className="bg-black/35 p-5 backdrop-blur-md">
                  <span className="text-[13px] font-semibold tracking-widest" style={{ color: accentOnDark }}>
                    {number(i)}
                  </span>
                  <p className="mt-2 text-[15px] font-medium leading-snug">{feature.title}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}

export function HorizonFeatures({ features, photo }: { features: TemplateText['features']; photo?: string }) {
  return (
    <div className="@container">
      <div className={cn('grid items-center gap-14', photo && '@3xl:grid-cols-[5fr_6fr] @3xl:gap-20')}>
        {photo && <ArchedPhoto src={photo} />}
        <ol className={cn('divide-y divide-black/10 text-left', !photo && 'mx-auto max-w-3xl')}>
          {features.map((feature, i) => (
            <li key={feature.title} className="flex gap-6 py-7 first:pt-0 last:pb-0">
              <span
                aria-hidden="true"
                className="w-10 shrink-0 text-[26px] leading-none"
                style={{ ...headingFont, color: accentInk }}
              >
                {number(i)}
              </span>
              <div>
                <h3 className="text-[22px] font-medium leading-snug text-[color:var(--site-heading,#1c1a1f)]">{feature.title}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-[color:var(--site-text,#55505a)]">{feature.description}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

type Section = LandingContent['sections'][number];

const outlineButton =
  'inline-flex h-12 items-center rounded-full border px-6 text-[15px] font-semibold transition-transform hover:-translate-y-0.5';

function SectionActions({ actions, className }: { actions: Section['actions']; className: string }) {
  if (actions.length === 0) return null;
  return (
    <div className="mt-10 flex flex-wrap gap-3">
      {actions.map((action) => (
        <Link key={`${action.route} ${action.label}`} href={action.route} className={cn(outlineButton, className)}>
          {action.label}
        </Link>
      ))}
    </div>
  );
}

/* Three looks, taken in turn: a photograph, the theme color and a tint of the accent. */
function Tile({ card, look, photo }: { card: Section['cards'][number]; look: number; photo?: string }) {
  const dark = look !== 2;
  const body = (
    <>
      {look === 0 && photo && (
        <>
          <Image
            src={photo}
            alt=""
            fill
            unoptimized
            className="-z-20 object-cover transition-transform duration-700 group-hover:scale-105"
          />
          <span
            aria-hidden="true"
            className="absolute inset-0 -z-10"
            style={{ background: `linear-gradient(to top, ${veil(96)} 15%, ${veil(55)} 60%, ${veil(20)} 100%)` }}
          />
        </>
      )}
      {look === 1 && (
        <span
          aria-hidden="true"
          className="absolute -right-16 -top-16 -z-10 size-64 rounded-full border border-(--tpl-accent) opacity-40 shadow-[0_0_0_40px_rgba(255,255,255,.05)]"
        />
      )}
      <h3 className="text-[30px] leading-tight">{card.title}</h3>
      <p className={cn('mt-3 text-[15px] leading-relaxed', dark ? 'text-white/85' : 'text-[#46414c]')}>
        {card.description}
      </p>
      {card.link && (
        <span className="mt-6 inline-flex items-center gap-2 text-[14px] font-semibold">
          {card.link.label}
          <ArrowRight aria-hidden="true" className="size-4 transition-transform group-hover:translate-x-1" />
        </span>
      )}
    </>
  );
  const className = cn(
    'group relative isolate flex h-full min-h-[300px] flex-col justify-end overflow-hidden p-8 rounded-(--tpl-radius) @3xl:min-h-[400px]',
    dark ? 'site-on-colour text-white' : 'text-[#1c1a1f]',
    card.link && 'transition-transform hover:-translate-y-1',
    lift
  );
  const style = {
    background:
      look === 2
        ? 'color-mix(in srgb, var(--tpl-accent) 30%, white)'
        : look === 1
          ? 'var(--tpl-primary)'
          : shade,
  };

  return card.link ? (
    <Link href={card.link.route} className={className} style={style}>
      {body}
    </Link>
  ) : (
    <div className={className} style={style}>
      {body}
    </div>
  );
}

function TileSection({ section, photo }: { section: Section; photo?: string }) {
  return (
    <section className="@container bg-[var(--site-background,#fff)] px-6 py-16 text-left sm:py-28">
      <div className="mx-auto max-w-6xl">
        <div className="grid items-end gap-6 @3xl:grid-cols-2 @3xl:gap-16">
          <div>
            {section.eyebrow && <Kicker>{section.eyebrow}</Kicker>}
            <h2 className="mt-4 text-balance text-[34px] leading-tight text-[color:var(--site-heading,#1c1a1f)] @3xl:text-[52px]">{section.title}</h2>
          </div>
          <div>
            {section.paragraphs.map((paragraph) => (
              <p key={paragraph} className="mt-3 text-[17px] leading-relaxed text-[color:var(--site-text,#55505a)]">
                {paragraph}
              </p>
            ))}
          </div>
        </div>
        {section.cards.length > 0 && (
          <ul className={cn('mt-12 grid gap-5', section.cards.length > 1 && '@3xl:grid-cols-2', section.cards.length > 2 && '@3xl:grid-cols-3')}>
            {section.cards.map((card, i) => (
              <li key={card.title}>
                <Tile card={card} look={i % 3} photo={photo} />
              </li>
            ))}
          </ul>
        )}
        <SectionActions actions={section.actions} className="border-(--tpl-primary) text-(--tpl-primary)" />
      </div>
    </section>
  );
}

function StorySection({ section, photo }: { section: Section; photo?: string }) {
  return (
    <section className="site-on-colour @container px-6 py-16 text-left text-white sm:py-28" style={{ background: shade }}>
      <div className={cn('mx-auto grid max-w-6xl items-center gap-14', photo && '@3xl:grid-cols-[5fr_7fr] @3xl:gap-20')}>
        {photo && <ArchedPhoto src={photo} />}
        <div>
          {section.eyebrow && <Kicker onDark>{section.eyebrow}</Kicker>}
          <h2 className="mt-4 text-balance text-[34px] leading-tight @3xl:text-[52px]">{section.title}</h2>
          {section.paragraphs.map((paragraph) => (
            <p key={paragraph} className="mt-4 text-[17px] leading-relaxed text-white/80">
              {paragraph}
            </p>
          ))}
          {section.cards.length > 0 && (
            <ul className="mt-8 border-t border-white/15">
              {section.cards.map((card) => (
                <li key={card.title} className="border-b border-white/15 py-6">
                  <h3 className="text-[22px]">{card.title}</h3>
                  <p className="mt-1.5 text-[15px] leading-relaxed text-white/70">{card.description}</p>
                  {card.link && (
                    <Link
                      href={card.link.route}
                      className="mt-3 inline-flex items-center gap-2 text-[14px] font-semibold hover:underline"
                      style={{ color: accentOnDark }}
                    >
                      {card.link.label}
                      <ArrowRight aria-hidden="true" className="size-4" />
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          )}
          <SectionActions actions={section.actions} className="border-white/40 text-white" />
        </div>
      </div>
    </section>
  );
}

export function HorizonSections({ content, photos }: { content: LandingContent; photos?: TemplatePhotos }) {
  return (
    <>
      {content.sections.map((section, i) =>
        i % 2 === 0 ? (
          <TileSection key={section.title} section={section} photo={photos?.hero} />
        ) : (
          <StorySection key={section.title} section={section} photo={photos?.detail} />
        )
      )}

      {content.faqs.length > 0 && (
        <section className="@container bg-(--tpl-band) px-6 py-16 text-left sm:py-28">
          <div className="mx-auto grid max-w-6xl gap-10 @3xl:grid-cols-[4fr_7fr] @3xl:gap-20">
            {content.faqTitle && (
              <h2 className="text-balance text-[34px] leading-tight text-[color:var(--site-heading,#1c1a1f)] @3xl:text-[48px]">{content.faqTitle}</h2>
            )}
            <div className="border-t border-black/15">
              {content.faqs.map((faq) => (
                <details key={faq.question} className="group border-b border-black/15">
                  <summary
                    className="flex cursor-pointer list-none items-center justify-between gap-6 py-6 text-[21px] text-[color:var(--site-heading,#1c1a1f)]"
                    style={headingFont}
                  >
                    {faq.question}
                    <Plus aria-hidden="true" className="size-5 shrink-0 transition-transform group-open:rotate-45" style={{ color: accentInk }} />
                  </summary>
                  <p className="pb-6 text-[16px] leading-relaxed text-[color:var(--site-text,#55505a)]">{faq.answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}

/** The church home page's invitation to give, set as a single band. */
export function HorizonGiving({ say }: { say: (key: WordKey) => string }) {
  return (
    <section className="@container bg-[var(--site-background,#fff)] px-6 py-14 text-left sm:py-20">
      <div
        className="mx-auto flex max-w-6xl flex-col gap-7 p-8 rounded-(--tpl-radius) @3xl:flex-row @3xl:items-center @3xl:justify-between @3xl:p-12"
        style={{ background: 'color-mix(in srgb, var(--tpl-accent) 22%, white)' }}
      >
        <div>
          <Kicker>{say('giving.eyebrow')}</Kicker>
          <h2 className="mt-3 text-[32px] leading-tight text-[color:var(--site-heading,#1c1a1f)] @3xl:text-[40px]">{say('giving.title')}</h2>
          <p className="mt-2 max-w-lg text-[16px] leading-relaxed text-[color:var(--site-text,#46414c)]">
            {say('giving.text')}
          </p>
        </div>
        <Link
          href="/auth/login?next=/dashboard/givings/give"
          className="inline-flex h-[54px] shrink-0 items-center justify-center gap-2 rounded-full bg-(--tpl-primary) px-8 text-[15px] font-bold text-white transition-transform hover:-translate-y-0.5"
        >
          {say('giving.label')}
          <ArrowRight aria-hidden="true" className="size-4" />
        </Link>
      </div>
    </section>
  );
}

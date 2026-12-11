import type { ReactNode } from 'react';
import Image from 'next/image';
import type { TemplatePhotos } from '@/lib/api/site-photos';
import type { TemplateText } from '@/lib/api/template-design';
import { cn } from '@/lib/utils';

/*
 * The "horizon" template layout: a photograph filling the first screen, then the
 * features beside a picture in an arched frame.
 */

const shade = 'color-mix(in srgb, var(--tpl-primary) 55%, black)';
const veil = (percent: number) => `color-mix(in srgb, ${shade} ${percent}%, transparent)`;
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
          'relative isolate flex flex-col justify-end overflow-hidden px-6 pb-10 pt-32 text-left text-white @3xl:px-12 @3xl:pb-14',
          fullHeight ? 'min-h-screen' : 'min-h-[640px]'
        )}
        style={{ background: shade }}
      >
        {photos?.hero && (
          <Image src={photos.hero} alt="" fill unoptimized className="-z-20 object-cover object-[center_30%]" />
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
            <p className="flex items-center gap-3 text-[12px] font-semibold uppercase tracking-[0.26em] text-(--tpl-accent)">
              <span aria-hidden="true" className="h-px w-10 shrink-0 bg-(--tpl-accent)" />
              {text.eyebrow}
            </p>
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
                  <span className="text-[13px] font-semibold tracking-widest text-(--tpl-accent)">{number(i)}</span>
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
        {photo && (
          <div className="relative mx-auto w-full max-w-[420px] pr-4">
            <div
              aria-hidden="true"
              className="absolute inset-0 left-4 top-4 rounded-t-full border border-(--tpl-accent) rounded-b-(--tpl-radius)"
            />
            <Image
              src={photo}
              alt=""
              width={420}
              height={525}
              unoptimized
              className="relative aspect-[4/5] w-full rounded-t-full object-cover shadow-2xl rounded-b-(--tpl-radius)"
            />
          </div>
        )}
        <ol className={cn('divide-y divide-black/10 text-left', !photo && 'mx-auto max-w-3xl')}>
          {features.map((feature, i) => (
            <li key={feature.title} className="flex gap-6 py-7 first:pt-0 last:pb-0">
              <span
                aria-hidden="true"
                className="w-10 shrink-0 text-[26px] leading-none"
                style={{ fontFamily: 'var(--tpl-font)', color: 'color-mix(in srgb, var(--tpl-accent) 55%, black)' }}
              >
                {number(i)}
              </span>
              <div>
                <h3 className="text-[22px] font-medium leading-snug text-[#1c1a1f]">{feature.title}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-[#55505a]">{feature.description}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

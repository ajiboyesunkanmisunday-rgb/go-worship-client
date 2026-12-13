import type { CSSProperties, ReactNode } from 'react';
import Image from 'next/image';
import type { TemplatePhotos } from '@/lib/api/site-photos';
import type { TemplateDesign, TemplateLayout, TemplateText } from '@/lib/api/template-design';
import { cn } from '@/lib/utils';
import { HorizonFeatures, HorizonHero } from './horizon-sections';

/*
 * The sections of a home page, drawn in a template's layout. The live site and
 * the template previews both use them, so a preview shows what will be published.
 * Widths respond to the container, not the window, so a scaled preview keeps the
 * desktop arrangement.
 */

export function designVars(design: TemplateDesign, primary: string, accent: string): CSSProperties {
  return {
    '--tpl-primary': primary,
    '--tpl-accent': accent,
    '--tpl-radius': design.radius ?? '16px',
    '--tpl-font': design.font ?? 'inherit',
    // Horizon alternates white with a warm paper color.
    ...(design.layout === 'horizon' && { '--tpl-band': '#f8f3ea' }),
  } as CSSProperties;
}

const accentFill: CSSProperties = { background: 'var(--tpl-accent)' };
const accentText: CSSProperties = { color: 'var(--tpl-accent)' };
const rounded: CSSProperties = { borderRadius: 'var(--tpl-radius)' };
const headingFont: CSSProperties = { fontFamily: 'var(--tpl-font)' };

function Photos({ sources, className }: { sources: string[]; className?: string }) {
  return (
    <div className={cn('grid gap-4', className)}>
      {sources.map((src) => (
        <Image
          key={src}
          src={src}
          alt=""
          width={640}
          height={400}
          unoptimized
          className="aspect-[16/10] w-full object-cover"
          style={rounded}
        />
      ))}
    </div>
  );
}

export function TemplateHero({
  layout,
  text,
  title,
  tagline,
  actions,
  logo,
  photos,
  fullHeight,
}: {
  layout: TemplateLayout;
  text: TemplateText;
  title: ReactNode;
  tagline?: string;
  actions?: ReactNode;
  logo?: ReactNode;
  photos?: TemplatePhotos;
  fullHeight?: boolean;
}) {
  if (layout === 'horizon') {
    return <HorizonHero {...{ text, title, tagline, actions, logo, photos, fullHeight }} />;
  }

  const centred = layout === 'classic' || layout === 'stacked';
  const sideBySide = layout === 'mosaic' || layout === 'studio';
  const highlights = text.features.slice(0, 4);
  const pictures = [photos?.hero, photos?.detail].filter((src): src is string => Boolean(src));

  return (
    <div className="@container">
      <section
        className={cn('site-on-colour flex flex-col justify-center px-6 pb-14 pt-28 text-white @lg:pb-20 @lg:pt-32 @3xl:px-12', fullHeight && 'min-h-screen')}
        style={{
          background:
            'linear-gradient(140deg, color-mix(in srgb, var(--tpl-primary) 60%, black) 0%, var(--tpl-primary) 75%)',
        }}
      >
        <div
          className={cn(
            'mx-auto w-full max-w-6xl',
            sideBySide && 'grid items-center gap-12 @3xl:grid-cols-[1.2fr_1fr]',
            centred && 'text-center'
          )}
        >
          <div
            className={cn(centred && 'mx-auto max-w-4xl', layout === 'magazine' && 'border-l-8 pl-8')}
            style={layout === 'magazine' ? { borderColor: 'var(--tpl-accent)' } : undefined}
          >
            {logo}
            {text.eyebrow && (
              <p className="text-[13px] font-semibold uppercase tracking-widest" style={accentText}>
                {text.eyebrow}
              </p>
            )}
            <h1
              className={cn(
                'mt-4 font-bold leading-tight',
                layout === 'magazine'
                  ? 'text-[36px] @lg:text-[48px] @3xl:text-[80px]'
                  : 'text-[32px] @lg:text-[40px] @3xl:text-[62px]'
              )}
              style={headingFont}
            >
              {title}
            </h1>
            {tagline && <p className="mt-3 text-[16px] italic text-white/70">{tagline}</p>}
            {layout === 'stacked' && <div className="mx-auto mt-6 h-1.5 w-24 rounded-full" style={accentFill} />}
            {text.description && (
              <p className={cn('mt-6 max-w-2xl text-[18px] leading-relaxed text-white/80', centred && 'mx-auto')}>
                {text.description}
              </p>
            )}
            {actions && <div className={cn('mt-10 flex flex-wrap gap-4', centred && 'justify-center')}>{actions}</div>}
          </div>

          {layout === 'mosaic' && pictures.length > 0 && <Photos sources={pictures} />}

          {layout === 'mosaic' && pictures.length === 0 && (
            <div className="grid grid-cols-2 gap-4" aria-hidden="true">
              {highlights.map((feature, i) => (
                <div
                  key={feature.title}
                  className={cn(
                    'flex min-h-[130px] items-end p-4 text-[15px] font-semibold',
                    i % 3 === 0 ? 'text-[#111]' : 'bg-white/10'
                  )}
                  style={i % 3 === 0 ? { ...rounded, ...accentFill } : rounded}
                >
                  {feature.title}
                </div>
              ))}
            </div>
          )}

          {layout === 'studio' && (
            <div className="flex flex-col gap-4">
              {pictures.length > 0 && <Photos sources={pictures.slice(0, 1)} />}
              {highlights.length > 0 && (
                <ul className="bg-[var(--site-surface,#fff)] p-6 text-left text-[color:var(--site-heading,#111)] shadow-2xl" style={rounded} aria-hidden="true">
                  {highlights.map((feature) => (
                    <li
                      key={feature.title}
                      className="flex items-center gap-3 border-b border-[#eee] py-4 text-[15px] font-semibold last:border-0"
                    >
                      <span className="size-3 shrink-0 rounded-full" style={accentFill} />
                      {feature.title}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        {!sideBySide && pictures.length > 0 && (
          <Photos
            sources={pictures}
            className={cn('mx-auto mt-12 w-full', pictures.length > 1 ? 'max-w-6xl @3xl:grid-cols-2' : 'max-w-3xl')}
          />
        )}

        {layout === 'journey' && highlights.length > 0 && (
          <ol className="mx-auto mt-14 grid w-full max-w-6xl gap-6 @3xl:grid-cols-4" aria-hidden="true">
            {highlights.map((feature, i) => (
              <li key={feature.title} className="border-t-4 pt-4" style={{ borderColor: 'var(--tpl-accent)' }}>
                <span className="text-[28px] font-bold" style={accentText}>
                  {i + 1}
                </span>
                <p className="mt-1 text-[15px] font-semibold">{feature.title}</p>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}

export function TemplateFeatures({
  layout,
  features,
  photo,
}: {
  layout: TemplateLayout;
  features: TemplateText['features'];
  /** Shown beside the features by the layouts that have room for it. */
  photo?: string;
}) {
  if (layout === 'horizon') return <HorizonFeatures features={features} photo={photo} />;

  return (
    <div className="@container">
      <div
        className={cn(
          'grid gap-6',
          layout === 'stacked' || layout === 'journey' ? 'mx-auto max-w-3xl' : '@2xl:grid-cols-2',
          layout === 'magazine' && '@4xl:grid-cols-4'
        )}
      >
        {features.map((feature, i) => {
          const lead = layout === 'mosaic' && i === 0;
          return (
            <div
              key={feature.title}
              className={cn(
                layout === 'magazine' ? 'border-t-4 pt-5' : 'border border-[#eee] bg-[var(--site-surface,#fff)] p-7 shadow-sm',
                layout === 'journey' && 'flex gap-5',
                lead && '@2xl:col-span-2'
              )}
              style={
                layout === 'magazine'
                  ? { borderColor: 'var(--tpl-primary)' }
                  : { ...rounded, ...(lead && { background: 'color-mix(in srgb, var(--tpl-accent) 16%, white)' }) }
              }
            >
              {layout === 'journey' ? (
                <span
                  className="flex size-10 shrink-0 items-center justify-center rounded-full text-[16px] font-bold text-white"
                  style={{ background: 'var(--tpl-primary)' }}
                >
                  {i + 1}
                </span>
              ) : (
                layout !== 'magazine' && <span className="mb-4 block size-2 rounded-full" style={accentFill} />
              )}
              <div>
                <h3 className="text-[18px] font-bold text-[color:var(--site-heading,#111)]" style={headingFont}>
                  {feature.title}
                </h3>
                <p className="mt-2 text-[14px] leading-relaxed text-[color:var(--site-text,#555)]">{feature.description}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

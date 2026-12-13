import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import type { SiteContext } from '@/lib/api/site-context';
import { cn } from '@/lib/utils';

/*
 * The pieces public pages are built from. They take their colors, typeface and
 * corner radius from the --tpl-* values of the active template.
 */

export const shade = 'var(--site-dark, color-mix(in srgb, var(--tpl-primary) 55%, black))';
export const veil = (percent: number) => `color-mix(in srgb, ${shade} ${percent}%, transparent)`;
export const accentInk = 'color-mix(in srgb, var(--tpl-accent) 55%, black)';
/* A church may pick a dark accent, so it is lightened where it sits on a dark ground. */
export const accentOnDark = 'color-mix(in srgb, var(--tpl-accent) 50%, white)';
export const headingFont = { fontFamily: 'var(--tpl-font)' };
export const lift = 'shadow-[0_1px_2px_rgba(0,0,0,.05),0_18px_40px_-24px_rgba(0,0,0,.35)]';

/** A short label with a rule beside it, above a heading. */
export function Kicker({ children, onDark }: { children: React.ReactNode; onDark?: boolean }) {
  return (
    <p
      className="flex items-center gap-3 text-[12px] font-semibold uppercase tracking-[0.26em]"
      style={{ color: onDark ? accentOnDark : accentInk }}
    >
      <span aria-hidden="true" className="h-px w-10 shrink-0 bg-current" />
      {children}
    </p>
  );
}

/** A picture under an arch, with an outline set slightly off it. */
export function ArchedPhoto({ src, className }: { src: string; className?: string }) {
  return (
    <div className={cn('relative mx-auto w-full max-w-[420px] pr-4 pb-4', className)}>
      <div
        aria-hidden="true"
        className="absolute inset-0 left-4 top-4 rounded-t-full border border-(--tpl-accent) rounded-b-(--tpl-radius)"
      />
      <Image
        src={src}
        alt=""
        width={420}
        height={525}
        unoptimized
        className="relative aspect-[4/5] w-full rounded-t-full object-cover shadow-2xl rounded-b-(--tpl-radius)"
      />
    </div>
  );
}

export type PageHeading = { eyebrow?: string; title: string; description?: string };

/** The banner that opens every public page except the home page. */
export function PageHero({ eyebrow, title, description, photo }: PageHeading & { photo?: string }) {
  return (
    <header className="@container">
      <div
        className="site-on-colour relative isolate overflow-hidden px-6 pb-24 pt-32 text-white @3xl:px-12 @3xl:pb-32 @3xl:pt-44"
        style={{ background: shade }}
      >
        {photo && (
          <Image src={photo} alt="" fill unoptimized className="-z-20 object-cover object-[center_35%]" />
        )}
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10"
          style={{
            background: photo
              ? `linear-gradient(to right, ${veil(94)} 0%, ${veil(78)} 48%, ${veil(34)} 100%), linear-gradient(to bottom, ${veil(60)} 0%, transparent 35%)`
              : 'radial-gradient(60% 90% at 85% 10%, color-mix(in srgb, var(--tpl-accent) 38%, transparent), transparent 70%), radial-gradient(55% 80% at 5% 100%, color-mix(in srgb, var(--tpl-primary) 90%, white 10%), transparent 70%)',
          }}
        />
        <div className="mx-auto w-full max-w-6xl">
          {eyebrow && <Kicker onDark>{eyebrow}</Kicker>}
          <h1
            className="mt-5 max-w-[18ch] text-balance text-[40px] font-medium leading-[1.05] tracking-tight @lg:text-[54px] @3xl:text-[72px]"
            style={headingFont}
          >
            {title}
          </h1>
          {description && (
            <p className="mt-5 max-w-xl text-[17px] leading-relaxed text-white/85 @3xl:text-[19px]">{description}</p>
          )}
        </div>
      </div>
      {/* Reaches past the picture's edge, so no hairline of it shows under the curve. */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 80"
        preserveAspectRatio="none"
        className="relative -mt-8 -mb-px block h-[34px] w-full @3xl:-mt-14 @3xl:h-[58px]"
        style={{ fill: 'var(--tpl-band, #fafbff)' }}
      >
        <path d="M0 80V48C240 4 480 0 720 26s480 50 720 6v48Z" />
      </svg>
    </header>
  );
}

/** The template's closing invitation, across the full width of the page. */
export function ClosingInvitation({
  invitation,
  photo,
}: {
  invitation: NonNullable<NonNullable<SiteContext['landing']>['nextSteps']>;
  photo?: string;
}) {
  return (
    <section className="@container">
      <div className="site-on-colour relative isolate overflow-hidden px-6 py-20 text-center text-white @3xl:py-32" style={{ background: shade }}>
        {photo && <Image src={photo} alt="" fill unoptimized className="-z-20 object-cover" />}
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10"
          style={{ background: `radial-gradient(ellipse at center, ${veil(80)} 0%, ${veil(93)} 100%)` }}
        />
        <div className="mx-auto flex max-w-3xl flex-col items-center">
          {invitation.eyebrow && <Kicker onDark>{invitation.eyebrow}</Kicker>}
          <h2 className="mt-5 text-balance text-[34px] leading-tight @3xl:text-[56px]" style={headingFont}>
            {invitation.title}
          </h2>
          {invitation.description && (
            <p className="mt-5 max-w-xl text-[17px] leading-relaxed text-white/80">{invitation.description}</p>
          )}
          {invitation.actions.length > 0 && (
            <div className="mt-9 flex flex-wrap justify-center gap-4">
              {invitation.actions.map((action, i) => (
                <Link
                  key={`${action.route} ${action.label}`}
                  href={action.route}
                  className={cn(
                    'flex h-[54px] items-center gap-2 rounded-full px-8 text-[15px] font-bold transition-transform hover:-translate-y-0.5',
                    i === 0 ? 'text-[#1c1a1f]' : 'border border-white/40 text-white hover:bg-white/10'
                  )}
                  style={i === 0 ? { background: accentOnDark } : undefined}
                >
                  {action.label}
                  {i === 0 && <ArrowRight aria-hidden="true" className="size-4" />}
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

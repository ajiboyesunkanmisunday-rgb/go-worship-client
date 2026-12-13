import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Mail, MapPin, Phone } from 'lucide-react';
import type { SiteContext, SiteNavItem } from '@/lib/api/bootstrap';
import { themeColours } from '@/lib/api/template-design';
import { informationLinks, socialHandleLink } from '@/lib/footer-links';
import { brandInitials } from '@/lib/brand-asset';
import { siteWords } from '@/lib/site-text';

/** Pages the Help column already lists. */
const HELP_ROUTES = ['/', '/support', '/terms', '/privacy', '/documentation', '/downloads'];

const accentIcon = 'mt-0.5 size-4 shrink-0 text-[var(--footer-accent)]';

function LinkColumn({ title, links }: { title: string; links: SiteNavItem[] }) {
  return (
    <nav aria-label={title}>
      <h2 className="text-[12px] font-bold uppercase tracking-[0.18em] text-[var(--footer-accent)]">{title}</h2>
      <ul className="mt-5 flex flex-col gap-3">
        {links.map((link) => (
          <li key={link.label}>
            <Link
              href={link.route}
              className="group inline-flex items-center gap-1.5 text-[14px] text-white/75 transition-colors hover:text-white"
            >
              {link.label}
              <ArrowRight
                aria-hidden="true"
                className="size-3.5 -translate-x-1 opacity-0 transition-all group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100"
              />
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/**
 * The footer under every public page. The active template and the public contact
 * details fill it in, and it takes the site's colours, so it is there whichever
 * template or theme is in use.
 */
export function SiteFooter({ context }: { context: SiteContext | null }) {
  const branding = context?.branding;
  const footer = context?.footer;
  const { primary, accent } = themeColours(context?.design, branding);
  const name = branding?.organizationName ?? context?.displayName ?? 'Go Worship';
  const logo = branding?.darkLogoUrl ?? branding?.logoUrl;
  const say = siteWords(context?.siteText, name);
  const headline = footer?.headline ?? say('footer.headline');
  const about = footer?.description ?? branding?.tagline;
  const links = (footer?.links?.length ? footer.links : [{ label: say('footer.contactLabel'), route: '/contact' }]).filter(
    (link) => !HELP_ROUTES.includes(link.route)
  );
  const { publicEmail: email, publicPhone: phone, publicAddress: address } = branding ?? {};
  const handle = socialHandleLink(branding?.twitterHandle);
  const saved = footer?.social ?? [];
  const social = handle && !saved.some((link) => /^(x|twitter)$/i.test(link.label)) ? [...saved, handle] : saved;

  return (
    <footer
      className="site-on-colour relative overflow-hidden text-left text-white"
      style={
        {
          '--footer-accent': `color-mix(in srgb, ${accent} 60%, white)`,
          background: `var(--site-dark, linear-gradient(160deg, color-mix(in srgb, ${primary} 48%, black) 0%, color-mix(in srgb, ${primary} 24%, black) 100%))`,
        } as React.CSSProperties
      }
    >
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-1"
        style={{ background: `linear-gradient(90deg, transparent, ${accent}, transparent)` }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-32 -top-48 size-[520px] rounded-full opacity-20 blur-3xl"
        style={{ background: accent }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-56 -left-40 size-[520px] rounded-full opacity-30 blur-3xl"
        style={{ background: primary }}
      />

      <div className="relative mx-auto max-w-7xl px-6 pb-8 pt-16 lg:px-10">
        <div className="flex flex-col gap-8 rounded-3xl border border-white/10 bg-white/[0.06] p-8 backdrop-blur-sm md:flex-row md:items-center md:justify-between md:p-10">
          <p className="max-w-2xl text-[24px] font-bold leading-snug md:text-[30px]">{headline}</p>
          <div className="flex shrink-0 flex-wrap gap-3">
            <Link
              href="/contact"
              className="flex h-12 items-center gap-2 rounded-full bg-white px-6 text-[14px] font-bold text-[#111] transition-transform hover:-translate-y-0.5"
            >
              {say('footer.contactLabel')}
              <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
            <Link
              href="/auth/login"
              className="flex h-12 items-center rounded-full border border-white/30 px-6 text-[14px] font-semibold transition-colors hover:bg-white/10"
            >
              {say('footer.signInLabel')}
            </Link>
          </div>
        </div>

        <div className="grid gap-12 py-14 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1.4fr]">
          <div>
            <div className="flex items-center gap-3">
              {logo ? (
                <Image
                  src={logo}
                  unoptimized
                  alt=""
                  width={44}
                  height={44}
                  className={
                    branding?.darkLogoUrl
                      ? 'size-11 object-contain'
                      : 'size-11 rounded-xl bg-white object-contain p-1'
                  }
                />
              ) : (
                <span
                  aria-hidden="true"
                  className="flex size-11 items-center justify-center rounded-xl bg-white text-[18px] font-extrabold text-[#111]"
                >
                  {brandInitials(name)}
                </span>
              )}
              <span className="text-[18px] font-bold">{name}</span>
            </div>
            {about && <p className="mt-5 max-w-sm text-[14px] leading-relaxed text-white/70">{about}</p>}
            {social.length > 0 && (
              <ul className="mt-6 flex flex-wrap gap-2">
                {social.map((link) => (
                  <li key={link.route}>
                    <a
                      href={link.route}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-block rounded-full border border-white/20 px-4 py-1.5 text-[12px] font-medium text-white/80 transition-colors hover:border-white/60 hover:text-white"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <LinkColumn title={say('footer.exploreTitle')} links={links} />
          <LinkColumn
            title={say('footer.helpTitle')}
            links={informationLinks(branding, {
              home: say('footer.homeLabel'),
              support: say('footer.supportLabel'),
              terms: say('footer.termsLabel'),
              privacy: say('footer.privacyLabel'),
              documentation: say('footer.documentationLabel'),
              downloads: say('footer.downloadsLabel'),
            })}
          />

          {(email || phone || address) && (
            <div>
              <h2 className="text-[12px] font-bold uppercase tracking-[0.18em] text-[var(--footer-accent)]">
                {say('footer.reachTitle')}
              </h2>
              <address className="mt-5 flex flex-col gap-4 text-[14px] not-italic text-white/75">
                {email && (
                  <a href={`mailto:${email}`} className="flex gap-3 hover:text-white">
                    <Mail aria-hidden="true" className={accentIcon} />
                    <span className="break-all">{email}</span>
                  </a>
                )}
                {phone && (
                  <a href={`tel:${phone.replace(/[^+\d]/g, '')}`} className="flex gap-3 hover:text-white">
                    <Phone aria-hidden="true" className={accentIcon} />
                    {phone}
                  </a>
                )}
                {address && (
                  <span className="flex gap-3">
                    <MapPin aria-hidden="true" className={accentIcon} />
                    <span className="whitespace-pre-line">{address}</span>
                  </span>
                )}
              </address>
            </div>
          )}
        </div>

        <div className="flex flex-col gap-2 border-t border-white/10 pt-6 text-[12px] text-white/60 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} {name}. {say('footer.rights')}
          </p>
          {footer?.poweredByText && <p>{footer.poweredByText}</p>}
        </div>
      </div>
    </footer>
  );
}

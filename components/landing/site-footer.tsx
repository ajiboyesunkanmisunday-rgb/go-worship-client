import Image from 'next/image';
import Link from 'next/link';
import type { SiteContext } from '@/lib/api/bootstrap';

const LEGAL_LINKS = [
  { label: 'Support', route: '/support' },
  { label: 'Terms', route: '/terms' },
  { label: 'Privacy', route: '/privacy' },
];

const DEFAULT_LINKS = [
  { label: 'Contact', route: '/contact' },
  { label: 'Documentation', route: '/documentation' },
];

/**
 * The footer under every public page. The active template and the public contact
 * details fill it in; the name and legal links are there whichever template is used.
 */
export function SiteFooter({ context }: { context: SiteContext | null }) {
  const branding = context?.branding;
  const footer = context?.footer;
  const name = branding?.organizationName ?? context?.displayName ?? 'Go Worship';
  const about = footer?.description ?? branding?.tagline;
  const links = (footer?.links?.length ? footer.links : DEFAULT_LINKS).filter(
    (link) => !LEGAL_LINKS.some((legal) => legal.route === link.route)
  );
  const { publicEmail: email, publicPhone: phone, publicAddress: address } = branding ?? {};
  const social = footer?.social ?? [];

  return (
    <footer className="border-t border-[#ececf2] bg-white px-6 py-12 text-left">
      <div className="mx-auto max-w-7xl">
        {footer?.headline && (
          <p className="mb-8 max-w-xl text-[18px] font-bold text-[#111]">{footer.headline}</p>
        )}

        <div className="grid gap-10 sm:grid-cols-[2fr_1fr_1fr]">
          <div>
            <div className="flex items-center gap-2">
              {branding?.logoUrl && (
                <Image src={branding.logoUrl} alt="" width={28} height={28} className="size-7 rounded-md object-contain" />
              )}
              <span className="text-[15px] font-bold text-[#111]">{name}</span>
            </div>
            {about && <p className="mt-3 max-w-sm text-[13px] leading-relaxed text-[#555]">{about}</p>}
          </div>

          <nav aria-label="Footer">
            <h2 className="text-[13px] font-semibold text-[#111]">Explore</h2>
            <ul className="mt-3 flex flex-col gap-2">
              {links.map((link) => (
                <li key={link.route}>
                  <Link href={link.route} className="text-[13px] text-[#555] hover:text-[#111]">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {(email || phone || address || social.length > 0) && (
            <div>
              <h2 className="text-[13px] font-semibold text-[#111]">Contact us</h2>
              <address className="mt-3 flex flex-col gap-2 text-[13px] not-italic text-[#555]">
                {email && (
                  <a href={`mailto:${email}`} className="break-all hover:text-[#111]">
                    {email}
                  </a>
                )}
                {phone && (
                  <a href={`tel:${phone.replace(/[^+\d]/g, '')}`} className="hover:text-[#111]">
                    {phone}
                  </a>
                )}
                {address && <span className="whitespace-pre-line">{address}</span>}
                {social.map((link) => (
                  <a key={link.route} href={link.route} target="_blank" rel="noreferrer" className="hover:text-[#111]">
                    {link.label}
                  </a>
                ))}
              </address>
            </div>
          )}
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-[#f2f2f6] pt-6 text-[12px] text-[#666] sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} {name}. All rights reserved.
          </p>
          <div className="flex flex-wrap gap-4">
            {LEGAL_LINKS.map((link) => (
              <Link key={link.route} href={link.route} className="hover:text-[#111]">
                {link.label}
              </Link>
            ))}
          </div>
          {footer?.poweredByText && <p>{footer.poweredByText}</p>}
        </div>
      </div>
    </footer>
  );
}

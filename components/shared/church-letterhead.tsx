import Image from 'next/image';
import type { SiteBranding } from '@/lib/api/bootstrap';

/** The church's logo, name and public contact details, as printed at the top of a receipt or event sheet. */
export function ChurchLetterhead({ branding, showContact = false }: { branding?: SiteBranding; showContact?: boolean }) {
  const name = branding?.organizationName;

  return (
    <div className="flex w-full flex-col items-center gap-4">
      {branding?.logoUrl ? (
        <Image
          src={branding.logoUrl}
          alt={name ? `${name} logo` : 'Church logo'}
          width={174}
          height={64}
          unoptimized
          className="h-auto max-h-[64px] w-[146px] object-contain md:w-[174px]"
        />
      ) : (
        name && <span className="text-[20px] font-bold text-brand-blue">{name}</span>
      )}
      {showContact && (
        <div className="flex w-full flex-col items-start leading-[143%]">
          {branding?.logoUrl && name && <span className="font-bold">{name}</span>}
          {branding?.publicAddress && <span>{branding.publicAddress}</span>}
          {branding?.publicPhone && <a href={`tel:${branding.publicPhone}`}>{branding.publicPhone}</a>}
          {branding?.publicEmail && <a href={`mailto:${branding.publicEmail}`}>{branding.publicEmail}</a>}
        </div>
      )}
    </div>
  );
}

import { cn } from '@/lib/utils';

/** The church's logo, or its name in text when it has not uploaded one. */
export function BrandMark({
  logoUrl,
  name,
  className,
}: {
  logoUrl?: string;
  name?: string;
  className?: string;
}) {
  const label = name || 'Go Worship';
  if (logoUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={logoUrl} alt={label} className={cn('object-contain', className)} />
    );
  }
  return <span className={cn('block text-[22px] font-bold text-white', className)}>{label}</span>;
}

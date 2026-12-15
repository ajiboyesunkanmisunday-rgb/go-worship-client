import { cn } from '@/lib/utils';

/** The heading of a settings section, sized the same wherever one appears. */
export function SectionHeading({ children, className }: { children: React.ReactNode; className?: string }) {
  return <h2 className={cn('text-[22px] font-bold text-brand-blue', className)}>{children}</h2>;
}

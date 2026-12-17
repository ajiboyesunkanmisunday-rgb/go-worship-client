import { cn } from '@/lib/utils';

/** The heading of a section of a page, sized the same wherever one appears. */
export function SectionHeading({ children, className }: { children: React.ReactNode; className?: string }) {
  return <h2 className={cn('text-section-title', className)}>{children}</h2>;
}

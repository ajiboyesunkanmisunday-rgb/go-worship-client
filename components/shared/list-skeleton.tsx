/** Placeholder rows shown in the place of a list while it loads. */
export function ListSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div role="status" aria-label="Loading" className="flex flex-col gap-3 py-4">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="h-10 animate-pulse rounded-[10px] bg-[#eef1f6] motion-reduce:animate-none" />
      ))}
    </div>
  );
}

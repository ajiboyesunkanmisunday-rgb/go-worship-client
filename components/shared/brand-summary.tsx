/** The saved brand at a glance: its status, name and tagline. Colours are shown with the colour fields. */
export function BrandSummary({
  status,
  name,
  tagline,
}: {
  status?: string;
  name?: string;
  tagline?: string;
}) {
  return (
    <section
      aria-label="Current brand"
      className="rounded-[16px] bg-[#f6f8fc] p-5 sm:p-6"
    >
      <div className="min-w-0">
        {status && (
          <span className="rounded-full bg-[#eafaf0] px-2.5 py-1 text-[11px] font-semibold text-[#1c7c46]">{status}</span>
        )}
        <p className="mt-2 break-words text-[22px] font-bold text-brand-blue">{name}</p>
        {tagline && <p className="text-[13px] text-brand-gray-500">{tagline}</p>}
      </div>
    </section>
  );
}

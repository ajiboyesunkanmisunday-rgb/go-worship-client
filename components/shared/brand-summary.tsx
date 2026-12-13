/** The saved brand at a glance: its status, name, tagline and main colours. */
export function BrandSummary({
  status,
  name,
  tagline,
  colours,
}: {
  status?: string;
  name?: string;
  tagline?: string;
  colours: { label: string; value?: string }[];
}) {
  return (
    <section
      aria-label="Current brand"
      className="flex flex-wrap items-center justify-between gap-4 rounded-[16px] bg-[#f6f8fc] p-5 sm:p-6"
    >
      <div className="min-w-0">
        {status && (
          <span className="rounded-full bg-[#eafaf0] px-2.5 py-1 text-[11px] font-semibold text-[#1c7c46]">{status}</span>
        )}
        <p className="mt-2 break-words text-[22px] font-bold text-brand-blue">{name}</p>
        {tagline && <p className="text-[13px] text-brand-gray-500">{tagline}</p>}
      </div>
      <ul className="flex gap-2">
        {colours
          .filter((colour) => colour.value)
          .map(({ label, value }) => (
            <li
              key={label}
              title={`${label}: ${value}`}
              className="size-9 rounded-[8px] border border-black/10"
              style={{ background: value }}
            >
              <span className="sr-only">{`${label}: ${value}`}</span>
            </li>
          ))}
      </ul>
    </section>
  );
}

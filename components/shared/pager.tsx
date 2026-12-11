'use client';

const BUTTON =
  'rounded-[8px] border border-[#ddd] bg-white px-3 py-1.5 text-[13px] font-medium hover:bg-[#f5f5f5] disabled:opacity-50';

/** Record count, page size and page buttons for a list the server pages. */
export function Pager({
  page,
  size,
  totalPages,
  totalElements,
  onPage,
  onSize,
}: {
  page: number;
  size: number;
  totalPages: number;
  totalElements: number;
  onPage: (page: number) => void;
  onSize: (size: number) => void;
}) {
  return (
    <div className="mt-4 flex flex-wrap items-center justify-end gap-3 text-[13px]">
      <span>{totalElements} records</span>
      <label className="flex items-center gap-2">
        Rows per page
        <select
          value={size}
          onChange={(e) => {
            onPage(0);
            onSize(Number(e.target.value));
          }}
          className="h-[34px] rounded-[8px] border border-[#ddd] bg-white px-2"
        >
          {[10, 20, 50].map((value) => (
            <option key={value} value={value}>{value}</option>
          ))}
        </select>
      </label>
      <button type="button" className={BUTTON} disabled={page === 0} onClick={() => onPage(page - 1)}>Previous</button>
      <span>Page {page + 1}</span>
      <button type="button" className={BUTTON} disabled={page + 1 >= totalPages} onClick={() => onPage(page + 1)}>Next</button>
    </div>
  );
}

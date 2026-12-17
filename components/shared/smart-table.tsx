'use client';

import { EmptyState } from '@/components/shared/empty-state';
import { cn } from '@/lib/utils';
import { Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTopbarQuery } from './topbar-search';
import { matchesSearch } from '@/lib/list-search';
import { pageSummary, sortRows } from '@/lib/table-view';
import { SortToggle } from './sort-toggle';

export type SmartRow = {
  /** Rendered cells. */
  cells: React.ReactNode[];
  /** Plain-text version of the row, used for search + CSV export. */
  text: string[];
  /** Optional value used by the filter dropdown. */
  group?: string;
  /** When set, the entire row is clickable and navigates to this path. */
  href?: string;
  /** One value for each of the table's `sortOptions`, in the same order. */
  sortValues?: string[];
};

function toCsv(headers: string[], rows: SmartRow[]) {
  const esc = (v: string) => `"${String(v).replace(/"/g, '""')}"`;
  return [
    headers.map(esc).join(','),
    ...rows.map((r) => r.text.map(esc).join(',')),
  ].join('\n');
}

function download(filename: string, contents: string) {
  const blob = new Blob([contents], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

const STEP_ARROW = 'page-step';
const STEP_TEXT = 'page-step px-3';

/**
 * Table panel with WORKING controls: live search, filter dropdown,
 * Export CSV (real download), sorting and pagination.
 */
export function SmartTable({
  title,
  headers,
  rows,
  filterOptions,
  filterAll = 'All',
  filterByGroup = true,
  showSearch = true,
  showExport = true,
  csvHeaders,
  exportLabel = 'Export CSV',
  sortToggle = false,
  pageSize = 8,
  pageSizes,
  itemName,
  sortOptions,
  className,
  tableClassName = 'min-w-[760px]',
  emptyNode,
}: {
  title?: string;
  headers: string[];
  rows: SmartRow[];
  filterOptions?: string[];
  filterAll?: string;
  emptyNode?: React.ReactNode;
  /**
   * When true (default) the dropdown filters rows by `group`. When false the
   * options do not correspond to row content, so no dropdown is shown.
   */
  filterByGroup?: boolean;
  showSearch?: boolean;
  /** Hide the Export CSV button — e.g. the dashboard's compact Transactions
   * panel, whose design shows only a Newest/Oldest toggle. */
  showExport?: boolean;
  /** Column names for the export, where its columns differ from the table's. */
  csvHeaders?: string[];
  exportLabel?: string;
  sortToggle?: boolean;
  pageSize?: number;
  /** Lets the reader choose how many rows to show; the first is the default. */
  pageSizes?: number[];
  /** Singular noun for the rows. Shows the total, "Page x of y", First and Last. */
  itemName?: string;
  /** Names of the columns the reader can sort by; the first is the default. */
  sortOptions?: string[];
  className?: string;
  /** The width below which the table scrolls sideways. */
  tableClassName?: string;
}) {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState(filterAll);
  const [newest, setNewest] = useState(true);
  const [page, setPage] = useState(0);
  const [chosenSize, setSize] = useState<number>();
  const size = chosenSize ?? pageSizes?.[0] ?? pageSize;
  const [sortColumn, setSortColumn] = useState(0);
  const [descending, setDescending] = useState(false);
  const sortable = Boolean(sortOptions?.length);
  const topbarQuery = useTopbarQuery();

  const visible = useMemo(() => {
    const terms = [query, topbarQuery].map((t) => t.trim().toLowerCase()).filter(Boolean);
    let out = rows.filter((r) => terms.every((term) => matchesSearch(term, ...r.text)));
    if (filterByGroup && filterOptions && filter !== filterAll) {
      out = out.filter((r) => r.group === filter);
    }
    if (sortToggle && !newest) out = [...out].reverse();
    if (sortable) out = sortRows(out, sortColumn, descending);
    return out;
  }, [rows, query, topbarQuery, filter, newest, filterOptions, filterAll, filterByGroup, sortToggle, sortable, sortColumn, descending]);

  const pageCount = Math.max(1, Math.ceil(visible.length / size));
  const current = Math.min(page, pageCount - 1);
  const pageRows = visible.slice(current * size, current * size + size);

  return (
    <div className={cn('surface p-6', className)}>
      <div className="flex flex-wrap items-center justify-between gap-4">
        {title && (
          <h2 className="text-section-title">{title}</h2>
        )}

        <div className="flex flex-wrap items-center gap-3">
          {sortToggle && (
            <SortToggle
              newest={newest}
              onChange={(next) => {
                setNewest(next);
                setPage(0);
              }}
            />
          )}

          {sortOptions && sortable && (
            <>
              <label className="flex items-center gap-2 text-[12px] text-brand-gray-500">
                Sort by
                <select
                  value={sortColumn}
                  onChange={(e) => {
                    setSortColumn(Number(e.target.value));
                    setPage(0);
                  }}
                  className="tool-button px-2 text-black"
                >
                  {sortOptions.map((option, i) => (
                    <option key={option} value={i}>
                      {option}
                    </option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                onClick={() => {
                  setDescending((d) => !d);
                  setPage(0);
                }}
                title="Reverse the order"
                className="tool-button"
              >
                {descending ? 'Descending \u2193' : 'Ascending \u2191'}
              </button>
            </>
          )}

          {showSearch && (
            <div className="tool-field search-expand">
              <Search className="size-3.5 shrink-0 text-brand-gray-500" />
              <input
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(0);
                }}
                placeholder="Search"
                className="w-[120px] bg-transparent outline-none placeholder:text-brand-gray-500"
              />
            </div>
          )}

          {showExport && (
            <button
              type="button"
              onClick={() =>
                download(
                  `${(title ?? 'export').toLowerCase().replace(/\s+/g, '-')}.csv`,
                  toCsv(csvHeaders ?? headers, visible)
                )
              }
              className="tool-button"
            >
              {exportLabel}
            </button>
          )}

          {filterOptions && filterByGroup && (
            <select
              value={filter}
              onChange={(e) => {
                setFilter(e.target.value);
                setPage(0);
              }}
              className="tool-button"
            >
              <option value={filterAll}>{filterAll}</option>
              {filterOptions.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      <div className="mt-4 overflow-x-auto">
        <table data-filters-own-rows className={cn('grid-table', tableClassName)}>
          <thead>
            <tr>
              {headers.map((h) => (
                <th key={h}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {pageRows.map((r, i) => (
              <tr
                key={i}
                className={cn(r.href && 'cursor-pointer')}
                onClick={r.href ? () => router.push(r.href!) : undefined}
              >
                {r.cells.map((c, j) => (
                  <td key={j}>{c}</td>
                ))}
              </tr>
            ))}
            {pageRows.length === 0 && (
              <tr>
                <td colSpan={headers.length}>
                  {emptyNode ?? (
                    <EmptyState title="No results found" hint="Try a different search or clear the filters." />
                  )}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
        {itemName && (
          <span role="status" className="mr-2 text-[13px] text-brand-gray-500">
            {pageSummary(visible.length, itemName, current, pageCount)}
          </span>
        )}
        {pageSizes && (
          <label className="mr-2 flex items-center gap-2 text-[13px] text-brand-gray-500">
            Rows per page
            <select
              value={size}
              onChange={(e) => {
                setSize(Number(e.target.value));
                setPage(0);
              }}
              className="tool-button h-8 px-2 text-black"
            >
              {pageSizes.map((value) => (
                <option key={value} value={value}>{value}</option>
              ))}
            </select>
          </label>
        )}
        {itemName && (
          <button type="button" onClick={() => setPage(0)} disabled={current === 0} className={STEP_TEXT}>
            First
          </button>
        )}
        <span className="flex size-8 items-center justify-center rounded-[8px] bg-brand-blue text-[13px] text-white">
          {current + 1}
        </span>
        <button
          type="button"
          onClick={() => setPage(Math.max(0, current - 1))}
          disabled={current === 0}
          aria-label="Previous page"
          className={STEP_ARROW}
        >
          &lsaquo;
        </button>
        <button
          type="button"
          onClick={() => setPage(Math.min(pageCount - 1, current + 1))}
          disabled={current >= pageCount - 1}
          aria-label="Next page"
          className={STEP_ARROW}
        >
          &rsaquo;
        </button>
        {itemName && (
          <button type="button" onClick={() => setPage(pageCount - 1)} disabled={current >= pageCount - 1} className={STEP_TEXT}>
            Last
          </button>
        )}
      </div>
    </div>
  );
}

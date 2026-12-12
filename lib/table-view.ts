/** Rows ordered by one of their sort values, ignoring case and reading numbers as numbers. */
export function sortRows<T extends { sortValues?: string[] }>(rows: T[], column: number, descending: boolean): T[] {
  const direction = descending ? -1 : 1;
  return [...rows].sort(
    (a, b) =>
      direction *
      (a.sortValues?.[column] ?? '').localeCompare(b.sortValues?.[column] ?? '', undefined, {
        numeric: true,
        sensitivity: 'base',
      })
  );
}

/** Reads like "12 tenants · Page 1 of 2". */
export function pageSummary(total: number, noun: string, page: number, pageCount: number): string {
  return `${total} ${noun}${total === 1 ? '' : 's'} · Page ${page + 1} of ${pageCount}`;
}

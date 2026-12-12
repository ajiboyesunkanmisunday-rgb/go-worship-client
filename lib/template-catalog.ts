/** Searching, ordering and labelling the designs of the template library. */

export type CatalogEntry = {
  id?: string;
  name?: string;
  description?: string;
  collection?: string;
  providerType?: string;
  version?: string;
  createdAt?: string;
  content?: Record<string, unknown>;
};

export const CATALOG_SORTS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'name_asc', label: 'Name A–Z' },
  { value: 'name_desc', label: 'Name Z–A' },
  { value: 'version', label: 'Version' },
];

/** The collections that have at least one design. */
export const catalogCollections = (entries: CatalogEntry[]): string[] =>
  [...new Set(entries.map((entry) => entry.collection ?? '').filter(Boolean))].sort((a, b) => a.localeCompare(b));

const addedTime = (value: string | undefined): number => Date.parse(value ?? '') || 0;

export function browseCatalog<T extends CatalogEntry>(
  entries: T[],
  { search, collection, sort }: { search: string; collection: string; sort: string }
): T[] {
  const query = search.trim().toLowerCase();
  const byName = (a: T, b: T) => (a.name ?? '').localeCompare(b.name ?? '');
  const orders: Record<string, (a: T, b: T) => number> = {
    newest: (a, b) => addedTime(b.createdAt) - addedTime(a.createdAt) || byName(a, b),
    oldest: (a, b) => addedTime(a.createdAt) - addedTime(b.createdAt) || byName(a, b),
    name_asc: byName,
    name_desc: (a, b) => byName(b, a),
    version: (a, b) => (b.version ?? '').localeCompare(a.version ?? '', undefined, { numeric: true }) || byName(a, b),
  };
  return entries
    .filter(
      (entry) =>
        (collection === 'all' || entry.collection === collection) &&
        `${entry.name ?? ''} ${entry.description ?? ''} ${entry.collection ?? ''}`.toLowerCase().includes(query)
    )
    .sort(orders[sort] ?? orders.newest);
}

/** Added within the last calendar month. A missing or future date is not new. */
export function isNewDesign(addedAt: string | undefined, now = new Date()): boolean {
  const added = Date.parse(addedAt ?? '');
  if (!Number.isFinite(added) || added > now.getTime()) return false;
  const cutoff = new Date(now);
  cutoff.setUTCDate(1);
  cutoff.setUTCMonth(cutoff.getUTCMonth() - 1);
  // A month earlier than 31 March is the last day of February.
  const lastDay = new Date(Date.UTC(cutoff.getUTCFullYear(), cutoff.getUTCMonth() + 1, 0)).getUTCDate();
  cutoff.setUTCDate(Math.min(now.getUTCDate(), lastDay));
  return added >= cutoff.getTime();
}

/** A library design's content as JSON that can be edited and saved as a new design. */
export function libraryCopyJson(entry: CatalogEntry): string {
  const content = entry.content ?? {};
  const metadata = content['metadata'] as Record<string, unknown> | undefined;
  return JSON.stringify(
    {
      ...content,
      metadata: {
        ...metadata,
        templateVersion: metadata?.['templateVersion'] ?? entry.version,
        libraryOrigin: entry.id,
        // The copy is dated when it is added, not when the original was.
        libraryAddedAt: undefined,
      },
    },
    null,
    2
  );
}

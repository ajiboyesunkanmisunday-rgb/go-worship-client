export type ListPage<T> = { content?: T[]; totalElements?: number };

/**
 * One page of several lists joined end to end. Each list has to hold at least
 * its first `(page + 1) * size` entries.
 */
export function joinedPage<T>(lists: ListPage<T>[], page: number, size: number) {
  const content = lists.flatMap((list) => list.content ?? []).slice(page * size, (page + 1) * size);
  const totalElements = lists.reduce((total, list) => total + (list.totalElements ?? 0), 0);
  return { content, totalElements, totalPages: Math.ceil(totalElements / size) };
}

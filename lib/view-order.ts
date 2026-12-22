/**
 * A reader's own arrangement of a list, kept in this browser. It changes what
 * the reader sees; it is never sent to the API.
 */

const PREFIX = 'go-worship:view-order:';

type OrderStore = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

function browserStore(): OrderStore | undefined {
  try {
    return typeof window === 'undefined' ? undefined : window.localStorage;
  } catch {
    return undefined;
  }
}

/** Puts `items` in the saved order. Items missing from the order keep their own order, after the rest. */
export function applyOrder<T>(items: T[], order: string[], idOf: (item: T) => string): T[] {
  const position = new Map(order.map((id, index) => [id, index]));
  const known = items.filter((item) => position.has(idOf(item)));
  const unknown = items.filter((item) => !position.has(idOf(item)));
  known.sort((a, b) => position.get(idOf(a))! - position.get(idOf(b))!);
  return [...known, ...unknown];
}

/** Moves `fromId` to the place `toId` holds. Returns the list unchanged when either is missing. */
export function moveItem(ids: string[], fromId: string, toId: string): string[] {
  const from = ids.indexOf(fromId);
  const to = ids.indexOf(toId);
  if (from < 0 || to < 0 || from === to) return ids;
  const next = [...ids];
  next.splice(to, 0, next.splice(from, 1)[0]);
  return next;
}

export function loadOrder(name: string, store = browserStore()): string[] {
  if (!store) return [];
  try {
    const saved = JSON.parse(store.getItem(PREFIX + name) ?? '[]') as unknown;
    return Array.isArray(saved) ? saved.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

export function saveOrder(name: string, order: string[], store = browserStore()): void {
  if (!store) return;
  try {
    if (order.length === 0) store.removeItem(PREFIX + name);
    else store.setItem(PREFIX + name, JSON.stringify(order));
  } catch {
    // Storage is full or blocked; the new order lasts until the page is reloaded.
  }
}

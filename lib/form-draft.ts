const PREFIX = 'form-draft:';

export type FormDraftRecord<T> = { savedAt: number; value: T };

type ReadableStore = Pick<Storage, 'getItem'>;
type WritableStore = Pick<Storage, 'setItem'>;
type RemovableStore = Pick<Storage, 'removeItem'>;

// A draft is a convenience. When storage is unavailable (private browsing, quota), the form
// carries on without one rather than blocking the person who is typing.

export function readFormDraft<T>(store: ReadableStore, key: string): FormDraftRecord<T> | null {
  try {
    const raw = store.getItem(PREFIX + key);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) return null;
    const { savedAt, value } = parsed as Partial<FormDraftRecord<T>>;
    return typeof savedAt === 'number' && value !== undefined ? { savedAt, value } : null;
  } catch {
    return null;
  }
}

export function writeFormDraft<T>(store: WritableStore, key: string, value: T, now = Date.now()): void {
  try {
    store.setItem(PREFIX + key, JSON.stringify({ savedAt: now, value }));
  } catch {
    /* see note above */
  }
}

export function removeFormDraft(store: RemovableStore, key: string): void {
  try {
    store.removeItem(PREFIX + key);
  } catch {
    /* see note above */
  }
}

export function clearAllFormDrafts(store: Storage): void {
  try {
    const keys: string[] = [];
    for (let i = 0; i < store.length; i += 1) {
      const key = store.key(i);
      if (key?.startsWith(PREFIX)) keys.push(key);
    }
    keys.forEach((key) => store.removeItem(key));
  } catch {
    /* see note above */
  }
}

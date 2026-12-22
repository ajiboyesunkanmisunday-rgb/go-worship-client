/**
 * The API keeps a profile photo in private storage and gives no address to read
 * it back. After an upload the browser keeps a small copy, and the page shows it
 * while the stored photo is still the one that was uploaded from this browser.
 */

const PREFIX = 'go-worship:profile-photo:';

type PhotoStore = Pick<Storage, 'getItem' | 'setItem'>;

function browserStore(): PhotoStore | undefined {
  try {
    return typeof window === 'undefined' ? undefined : window.localStorage;
  } catch {
    return undefined;
  }
}

export function rememberPhoto(userId: string, avatarPath: string, dataUrl: string, store = browserStore()): void {
  if (!store || !userId || !avatarPath || !dataUrl.startsWith('data:image/')) return;
  try {
    store.setItem(PREFIX + userId, JSON.stringify({ avatarPath, dataUrl }));
  } catch {
    // Storage is full or blocked; the photo still shows until the page is reloaded.
  }
}

/** The kept copy, only while `avatarPath` is still the stored photo it was made from. */
export function recallPhoto(userId: string | undefined, avatarPath: string | undefined, store = browserStore()): string | undefined {
  if (!store || !userId || !avatarPath) return undefined;
  try {
    const kept = JSON.parse(store.getItem(PREFIX + userId) ?? 'null') as { avatarPath?: string; dataUrl?: string } | null;
    return kept?.avatarPath === avatarPath && kept.dataUrl?.startsWith('data:image/') ? kept.dataUrl : undefined;
  } catch {
    return undefined;
  }
}

/** A square JPEG copy of the photo, cropped from the centre. */
export async function photoPreviewDataUrl(file: Blob, size = 256): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('The photo could not be prepared.');
  const side = Math.min(bitmap.width, bitmap.height);
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, size, size);
  context.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, size, size);
  bitmap.close();
  return canvas.toDataURL('image/jpeg', 0.85);
}

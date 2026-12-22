/** Rules for a profile photo, and the signal that tells open menus a new one was saved. */

export const PHOTO_MAX_BYTES = 5 * 1024 * 1024;

const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

export const PHOTO_HINT = 'JPG, PNG, WebP or GIF, up to 5 MB.';

/** Why a file cannot be a profile photo, or null when it can. */
export function photoProblem(file: { type: string; size: number }): string | null {
  if (!PHOTO_TYPES.includes(file.type.toLowerCase())) return `Choose a photo in one of these formats: ${PHOTO_HINT.replace(/, up to.*$/, '')}.`;
  if (file.size > PHOTO_MAX_BYTES) return 'That photo is larger than 5 MB. Choose a smaller one.';
  if (file.size === 0) return 'That file is empty. Choose another photo.';
  return null;
}

export const PROFILE_PHOTO_EVENT = 'go-worship:profile-photo';

export function announceProfilePhoto(url: string) {
  window.dispatchEvent(new CustomEvent<string>(PROFILE_PHOTO_EVENT, { detail: url }));
}

/** Calls `listener` with the address of each newly saved photo; returns the function that stops listening. */
export function onProfilePhoto(listener: (url: string) => void): () => void {
  const handler = (event: Event) => listener((event as CustomEvent<string>).detail);
  window.addEventListener(PROFILE_PHOTO_EVENT, handler);
  return () => window.removeEventListener(PROFILE_PHOTO_EVENT, handler);
}

/** The first letters of the first two words of a name. */
export function initialsOf(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join('');
}

const VECTOR_OR_RASTER = ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'];
const PHOTO_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
const MB = 1024 * 1024;

export const BRAND_IMAGE_RULES: Record<string, { types: string[]; maxBytes: number }> = {
  LOGO: { types: VECTOR_OR_RASTER, maxBytes: 5 * MB },
  LOGO_DARK: { types: VECTOR_OR_RASTER, maxBytes: 5 * MB },
  LOGO_MARK: { types: VECTOR_OR_RASTER, maxBytes: 5 * MB },
  FAVICON: { types: ['image/png', 'image/x-icon', 'image/vnd.microsoft.icon', 'image/svg+xml'], maxBytes: MB },
  APPLE_TOUCH_ICON: { types: ['image/png'], maxBytes: MB },
  OG_IMAGE: { types: PHOTO_TYPES, maxBytes: 10 * MB },
  LOGIN_BACKGROUND: { types: PHOTO_TYPES, maxBytes: 10 * MB },
};

/** Why a file cannot be used for a brand image, or null when it can. */
export function brandImageProblem(category: string, label: string, file: { size: number; type: string }): string | null {
  const rule = BRAND_IMAGE_RULES[category];
  if (!rule) return 'This image location is not supported.';
  if (!file.size || file.size > rule.maxBytes || !rule.types.includes(file.type)) {
    return `Choose a supported image for ${label}. Maximum size: ${rule.maxBytes / MB} MB.`;
  }
  return null;
}

export type BrandScope = 'platform' | 'church';

/** The places a brand image can be uploaded for, in the order they are listed. */
export const BRAND_SLOTS = [
  { category: 'OG_IMAGE', label: 'Landing page image' },
  { category: 'LOGIN_BACKGROUND', label: 'Sign-in background' },
  { category: 'LOGO', label: 'Primary logo' },
  { category: 'LOGO_DARK', label: 'Logo on dark backgrounds' },
  { category: 'LOGO_MARK', label: 'Logo mark' },
  { category: 'FAVICON', label: 'Browser favicon' },
  { category: 'APPLE_TOUCH_ICON', label: 'Apple touch icon' },
];

/** Where the website shows the image uploaded for a place. */
export function brandSlotUse(category: string, scope: BrandScope): string {
  const uses: Record<string, string> = {
    OG_IMAGE: 'Photo at the top of the home page and the picture shown when a link to it is shared. It is separate from the sign-in background.',
    LOGIN_BACKGROUND: 'Picture beside the sign-in form on larger screens. Phones leave it out.',
    LOGO: 'Main identity on public pages and sign-in screens. An SVG or PNG with a transparent background works well.',
    LOGO_DARK:
      scope === 'platform'
        ? 'Logo on dark areas: the admin sidebar, the website footer and the home page header over its photo. Use light lettering on a transparent background.'
        : 'Logo on dark areas: the website footer and the home page header over its photo. Use light lettering on a transparent background.',
    LOGO_MARK: 'Small square logo for website and admin page headers, where the full logo does not fit.',
    FAVICON: 'Icon in the browser tab and bookmarks. Use a square PNG, SVG or ICO. Browsers may keep the old one for a while.',
    APPLE_TOUCH_ICON: 'Icon saved to the home screen of an iPhone or iPad. Use a square PNG.',
  };
  return uses[category] ?? '';
}

/** The letters shown where a brand has no logo: the first of its first two words. */
export function brandInitials(name: string): string {
  const words = name.split(/[\s-]+/).filter((word) => /[\p{L}\p{N}]/u.test(word));
  return words
    .slice(0, 2)
    .map((word) => [...word.replace(/^[^\p{L}\p{N}]+/u, '')][0]?.toUpperCase() ?? '')
    .join('');
}

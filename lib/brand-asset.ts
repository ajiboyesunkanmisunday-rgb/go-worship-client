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

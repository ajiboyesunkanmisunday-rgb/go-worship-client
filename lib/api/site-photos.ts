type R = Record<string, unknown>;

const object = (value: unknown): R =>
  value && typeof value === 'object' && !Array.isArray(value) ? (value as R) : {};

export type PhotoSlot = 'hero' | 'detail';
export type TemplatePhotos = Partial<Record<PhotoSlot, string>>;

/** The photos a website shows. */
export type SitePhotos = TemplatePhotos & { signIn?: string };

/** Library templates carry their photos inside themselves, as JPEG data addresses. */
const BUNDLED = /^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]*={0,2}$/;
const LARGEST_BUNDLED = 200_000;

export function templatePhotos(content: unknown): TemplatePhotos {
  const images = object(object(object(content).metadata).bundledImages);
  const photo = (value: unknown) =>
    typeof value === 'string' && value.length <= LARGEST_BUNDLED && BUNDLED.test(value) ? value : undefined;
  return { hero: photo(images.hero), detail: photo(images.detail) };
}

/** The first image the account has uploaded for one of these places. */
export function uploadedImage(brand: unknown, categories: string[]): string | undefined {
  const assets = object(brand).assets;
  if (!Array.isArray(assets)) return undefined;
  for (const category of categories) {
    const asset = assets.map(object).find((a) => a.category === category && a.active !== false);
    if (typeof asset?.url === 'string' && /^(\/(?!\/)|https:\/\/)/.test(asset.url)) return asset.url;
  }
  return undefined;
}

/**
 * The account's logos. The dark one is drawn for dark backgrounds and the mark
 * for small squares; each falls back to the main logo.
 */
export function brandLogos(brand: unknown) {
  const { logoUrl, logo } = object(brand);
  const main =
    uploadedImage(brand, ['LOGO']) ?? (typeof logoUrl === 'string' && logoUrl ? logoUrl : undefined) ??
    (typeof logo === 'string' && logo ? logo : undefined) ?? uploadedImage(brand, ['LOGO_MARK']);
  return {
    logoUrl: main,
    darkLogoUrl: uploadedImage(brand, ['LOGO_DARK']),
    markUrl: uploadedImage(brand, ['LOGO_MARK']) ?? main,
  };
}

/**
 * From the public site response: a photo the account uploaded, else the one its
 * template came with. The template's are linked to rather than repeated in every
 * page, unless `inline` asks for the pictures themselves.
 */
export function sitePhotos(site: unknown, inline = false): SitePhotos {
  const content = object(object(object(site).siteTemplate).content);
  const own = templatePhotos(content);
  const linked = (slot: PhotoSlot) => {
    const photo = own[slot];
    if (!photo || inline) return photo;
    return `/bff/site-photo/${slot}?v=${encodeURIComponent(`${content.templateCode ?? ''}-${photo.length}`)}`;
  };
  const brand = object(site).brand;

  return {
    hero: uploadedImage(brand, ['OG_IMAGE', 'LOGIN_BACKGROUND']) ?? linked('hero'),
    detail: linked('detail'),
    signIn: uploadedImage(brand, ['LOGIN_BACKGROUND', 'OG_IMAGE']) ?? linked('hero'),
  };
}

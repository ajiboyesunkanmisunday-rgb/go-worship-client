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

const photo = (value: unknown) =>
  typeof value === 'string' && value.length <= LARGEST_BUNDLED && BUNDLED.test(value) ? value : undefined;

const photosUnder = (content: unknown, key: 'bundledImages' | 'siteImages'): TemplatePhotos => {
  const images = object(object(object(content).metadata)[key]);
  return { hero: photo(images.hero), detail: photo(images.detail) };
};

/** The pictures an administrator put into this template. */
export const chosenPhotos = (content: unknown): TemplatePhotos => photosUnder(content, 'siteImages');

/** A template's pictures: the chosen ones, else those it came with. */
export function templatePhotos(content: unknown): TemplatePhotos {
  const chosen = chosenPhotos(content);
  const bundled = photosUnder(content, 'bundledImages');
  return { hero: chosen.hero ?? bundled.hero, detail: chosen.detail ?? bundled.detail };
}

/** Changes when the picture does, so a replaced picture is fetched again. */
const stamp = (text: string) => {
  let hash = 5381;
  for (let i = 0; i < text.length; i += 1) hash = (hash * 33 + text.charCodeAt(i)) >>> 0;
  return hash.toString(36);
};

export type SlotAsset = { id?: string; category?: string; url?: string; fileName?: string; active?: boolean };

const usable = (assets: unknown, category: string) =>
  (Array.isArray(assets) ? (assets as unknown[]) : [])
    .map(object)
    .find(
      (a) => a.category === category && a.active !== false && typeof a.url === 'string' && /^(\/(?!\/)|https:\/\/)/.test(a.url)
    ) as (SlotAsset & { url: string }) | undefined;

/** The first image the account has uploaded for one of these places. */
export function uploadedImage(brand: unknown, categories: string[]): string | undefined {
  const { assets } = object(brand);
  for (const category of categories) {
    const asset = usable(assets, category);
    if (asset) return asset.url;
  }
  return undefined;
}

/** What visitors see for one image place, and where it comes from. */
export type SlotImage = {
  state: 'saved' | 'template' | 'standin' | 'standard' | 'empty';
  src?: string;
  fileName?: string;
  id?: string;
  /** The place whose image is shown because this one has none. */
  standIn?: string;
};

const STAND_INS: Record<string, string[]> = {
  LOGO: ['LOGO_MARK'],
  LOGO_DARK: ['LOGO', 'LOGO_MARK'],
  LOGO_MARK: ['LOGO'],
};

export function slotImage(category: string, assets: unknown, templatePhoto?: string): SlotImage {
  const own = usable(assets, category);
  if (own) return { state: 'saved', src: own.url, fileName: own.fileName, id: own.id };
  if ((category === 'OG_IMAGE' || category === 'LOGIN_BACKGROUND') && templatePhoto) {
    return { state: 'template', src: templatePhoto };
  }
  // The same order as brandLogos and the dark footer.
  for (const standIn of STAND_INS[category] ?? []) {
    const other = usable(assets, standIn);
    if (other) return { state: 'standin', src: other.url, standIn };
  }
  if (category === 'FAVICON') return { state: 'standard', src: '/icon.svg' };
  return { state: 'empty' };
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
 * From the public site response: the picture chosen in the template, else one
 * the account uploaded, else the one the template came with. The template's are
 * linked to rather than repeated in every page, unless `inline` asks for the
 * pictures themselves.
 */
export function sitePhotos(site: unknown, inline = false): SitePhotos {
  const content = object(object(object(site).siteTemplate).content);
  const own = templatePhotos(content);
  const linked = (slot: PhotoSlot) => {
    const photo = own[slot];
    if (!photo || inline) return photo;
    return `/bff/site-photo/${slot}?v=${encodeURIComponent(`${content.templateCode ?? ''}-${stamp(photo)}`)}`;
  };
  const brand = object(site).brand;

  return {
    hero: (chosenPhotos(content).hero ? undefined : uploadedImage(brand, ['OG_IMAGE'])) ?? linked('hero'),
    detail: linked('detail'),
    signIn: uploadedImage(brand, ['LOGIN_BACKGROUND']) ?? linked('hero'),
  };
}

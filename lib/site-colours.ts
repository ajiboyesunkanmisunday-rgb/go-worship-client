/*
 * The colours a template's pages can be given. A choice is saved in the
 * template under `metadata.siteColors`; the server fixes a church's design
 * values but leaves the metadata to it.
 */

export const SITE_COLOURS = [
  { key: 'primary', name: 'Main color', hint: 'Buttons, links and colored panels.' },
  { key: 'accent', name: 'Accent', hint: 'Small headings, numbers and highlights.' },
  { key: 'heading', name: 'Headings', hint: 'Titles on light backgrounds.', variable: '--site-heading', standard: '#111111' },
  { key: 'text', name: 'Body text', hint: 'Paragraphs and captions on light backgrounds.', variable: '--site-text', standard: '#555555' },
  { key: 'background', name: 'Page background', hint: 'Behind the page.', variable: '--site-background', standard: '#ffffff' },
  { key: 'surface', name: 'Cards', hint: 'Boxes that sit on the page.', variable: '--site-surface', standard: '#ffffff' },
  { key: 'band', name: 'Shaded sections', hint: 'The alternating light sections.', variable: '--tpl-band', standard: '#fafbff' },
  { key: 'dark', name: 'Dark sections', hint: 'Picture banners, dark panels and the footer.', variable: '--site-dark', standard: '#16214a' },
  { key: 'onDark', name: 'Text on color', hint: 'Words on colored and dark sections.', variable: '--site-on-dark', standard: '#ffffff' },
] as const;

export type ColourKey = (typeof SITE_COLOURS)[number]['key'];
export type SiteColours = Partial<Record<ColourKey, string>>;

const HEX = /^#[0-9a-f]{6}$/i;

/** The colours a template saved. Anything that is not a plain hex colour is ignored. */
export function savedColours(content: unknown): SiteColours {
  const saved = (content as { metadata?: { siteColors?: Record<string, unknown> } } | null | undefined)?.metadata
    ?.siteColors;
  return Object.fromEntries(
    SITE_COLOURS.flatMap(({ key }) => {
      const value = saved?.[key];
      return typeof value === 'string' && HEX.test(value) ? [[key, value]] : [];
    })
  );
}

/** CSS variables for the chosen colours; the rest keep the page's own. */
export function siteColourVars(colours: SiteColours | undefined): Record<string, string> {
  return Object.fromEntries(
    SITE_COLOURS.flatMap((colour) => {
      const value = colours?.[colour.key];
      return value && 'variable' in colour ? [[colour.variable, value]] : [];
    })
  );
}

/*
 * The brand record holds page colours too. Every account starts with the same
 * server values, so one of them applies only once it has been changed.
 */
const BRAND_PAGE_COLOURS = [
  { key: 'background', field: 'backgroundColor', unchanged: '#ffffff' },
  { key: 'surface', field: 'surfaceColor', unchanged: '#f6f8fb' },
  { key: 'heading', field: 'textColor', unchanged: '#1f2937' },
  { key: 'text', field: 'mutedTextColor', unchanged: '#6b7280' },
] as const;

export type BrandPageColours = Partial<Record<(typeof BRAND_PAGE_COLOURS)[number]['field'], string>>;

/** A page's colours: those chosen in the template, then those changed in the brand. */
export function pageColours(chosen: SiteColours | undefined, brand: BrandPageColours | undefined): SiteColours {
  const fromBrand = BRAND_PAGE_COLOURS.flatMap(({ key, field, unchanged }) => {
    const value = brand?.[field];
    return value && HEX.test(value) && value.toLowerCase() !== unchanged ? [[key, value]] : [];
  });
  return { ...Object.fromEntries(fromBrand), ...chosen };
}

/** Whether the brand's page colours leave text under the readable contrast of 4.5 to 1. */
export function hardToRead(brand: BrandPageColours | undefined): boolean {
  const colours = pageColours(undefined, brand);
  if (Object.keys(colours).length === 0) return false;
  const shown = (key: ColourKey) => {
    const colour = SITE_COLOURS.find((item) => item.key === key)!;
    return colours[key] ?? ('standard' in colour ? colour.standard : '');
  };
  return (['heading', 'text'] as const).some((text) =>
    (['background', 'surface'] as const).some((behind) => contrast(shown(text), shown(behind)) < 4.5)
  );
}

/** WCAG contrast between two hex colours, from 1 to 21. */
export function contrast(one: string, other: string): number {
  const luminance = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => {
      const channel = parseInt(hex.slice(i, i + 2), 16) / 255;
      return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const [light, dark] = [luminance(one), luminance(other)].sort((a, b) => b - a);
  return (light + 0.05) / (dark + 0.05);
}

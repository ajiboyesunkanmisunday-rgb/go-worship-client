export type TemplateLayout = 'classic' | 'mosaic' | 'stacked' | 'magazine' | 'journey' | 'studio';

export type TemplateDesign = {
  layout: TemplateLayout;
  primary?: string;
  accent?: string;
  font?: string;
  radius?: string;
};

export type TemplateText = {
  eyebrow?: string;
  title?: string;
  description?: string;
  features: Array<{ title: string; description: string }>;
};

type R = Record<string, unknown>;

const LAYOUTS: Record<string, TemplateLayout> = {
  mosaic: 'mosaic',
  stacked: 'stacked',
  magazine: 'magazine',
  journey: 'journey',
  studio: 'studio',
  'platform-studio': 'studio',
};

const object = (value: unknown): R =>
  value && typeof value === 'object' && !Array.isArray(value) ? (value as R) : {};

/** Template values end up in style attributes, so only the expected shapes pass. */
const matching = (value: unknown, pattern: RegExp): string | undefined =>
  typeof value === 'string' && pattern.test(value) ? value : undefined;

const COLOUR = /^#[0-9a-f]{6}$/i;

export function templateDesign(content: unknown): TemplateDesign {
  const tokens = object(object(content).designTokens);
  const palette = object(tokens.libraryPalette);
  return {
    layout: LAYOUTS[String(tokens.libraryLayout)] ?? 'classic',
    primary: matching(palette.primary, COLOUR),
    accent: matching(palette.accent, COLOUR),
    font: matching(object(tokens.typography).fontFamilyPrimary, /^[\w\s,'"-]{1,120}$/),
    radius: matching(tokens.borderRadius, /^\d{1,2}px$/),
  };
}

/**
 * The colors a brand holds, by where they show. The application never uses the
 * landing page's colors, and the public pages never use the application's.
 */
export const COLOUR_GROUPS = [
  {
    title: 'Application color',
    hint: 'Buttons, menus and highlights after signing in, and on the sign-in pages.',
    fields: [{ key: 'primaryColor', label: 'Application color' }],
  },
  {
    title: 'Landing page colors',
    hint: 'The public pages visitors see before signing in.',
    fields: [
      { key: 'secondaryColor', label: 'Landing page color' },
      { key: 'accentColor', label: 'Landing page accent' },
    ],
  },
] as const;

export const OTHER_COLOURS = {
  title: 'Other colors',
  hint: 'Saved with the brand. This website does not use them yet.',
  fields: [
    { key: 'backgroundColor', label: 'Background' },
    { key: 'surfaceColor', label: 'Surface' },
    { key: 'textColor', label: 'Text' },
    { key: 'mutedTextColor', label: 'Muted text' },
    { key: 'borderColor', label: 'Border' },
    { key: 'successColor', label: 'Success' },
    { key: 'warningColor', label: 'Warning' },
    { key: 'errorColor', label: 'Error' },
  ],
} as const;

/** The colors of the public pages: the brand's landing page colors, else the template's own. */
export function themeColours(
  design: TemplateDesign | undefined,
  brand: { secondaryColor?: string; accentColor?: string } | undefined
): { primary: string; accent: string } {
  return {
    primary: matching(brand?.secondaryColor, COLOUR) ?? design?.primary ?? '#263C87',
    accent: matching(brand?.accentColor, COLOUR) ?? design?.accent ?? '#FAA320',
  };
}

/**
 * CSS variables that color the application from the saved brand. A color that
 * is missing or malformed leaves the stylesheet's own in place.
 */
export function brandColourVars(brand: { primaryColor?: string } | undefined): Record<string, string> {
  const primary = matching(brand?.primaryColor, COLOUR);
  if (!primary) return {};
  const mix = (share: number, other: 'black' | 'white') =>
    `color-mix(in srgb, ${primary} ${share}%, ${other})`;
  return {
    '--brand-blue': primary,
    '--brand-dark-blue': mix(70, 'black'),
    '--brand-navy': mix(45, 'black'),
    '--brand-light-blue': mix(65, 'white'),
    '--brand-lighter-blue': mix(22, 'white'),
  };
}

/** Whose home page the template is drawn for; library designs word the two differently. */
export type TemplateAudience = 'platform' | 'church';

/** The home page wording in a template, with its name placeholders filled in. */
export function templateText(content: unknown, name: string, audience: TemplateAudience): TemplateText {
  const views = object(object(content).views);
  const { platformLanding, tenantLanding } = views;
  const landing = object(
    audience === 'platform' ? platformLanding ?? tenantLanding : tenantLanding ?? platformLanding
  );
  const hero = object(landing.hero);
  const fill = (value: unknown) =>
    typeof value === 'string' && value
      ? value.replace(/\{\{(tenantName|brandName)\}\}/g, name)
      : undefined;
  const features = Array.isArray(landing.features) ? landing.features.map(object) : [];
  return {
    eyebrow: fill(hero.eyebrow),
    title: fill(hero.title),
    description: fill(hero.description),
    features: features.flatMap((feature) => {
      const title = fill(feature.title);
      return title ? [{ title, description: fill(feature.description) ?? '' }] : [];
    }),
  };
}

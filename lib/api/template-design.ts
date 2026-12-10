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

type BrandColours = { primaryColor?: string; accentColor?: string } | undefined;

/** The colours public pages use: the saved brand's, else the template's own. */
export function themeColours(
  design: TemplateDesign | undefined,
  brand: BrandColours
): { primary: string; accent: string } {
  return {
    primary: matching(brand?.primaryColor, COLOUR) ?? design?.primary ?? '#263C87',
    accent: matching(brand?.accentColor, COLOUR) ?? design?.accent ?? '#FAA320',
  };
}

/**
 * CSS variables that recolour the whole application from the saved brand. A
 * colour that is missing or malformed leaves the stylesheet's own in place.
 */
export function brandColourVars(brand: BrandColours): Record<string, string> {
  const primary = matching(brand?.primaryColor, COLOUR);
  const accent = matching(brand?.accentColor, COLOUR);
  const mix = (colour: string, share: number, other: 'black' | 'white') =>
    `color-mix(in srgb, ${colour} ${share}%, ${other})`;
  return {
    ...(primary && {
      '--brand-blue': primary,
      '--brand-dark-blue': mix(primary, 70, 'black'),
      '--brand-navy': mix(primary, 45, 'black'),
      '--brand-light-blue': mix(primary, 65, 'white'),
      '--brand-lighter-blue': mix(primary, 22, 'white'),
    }),
    ...(accent && {
      '--brand-yellow': accent,
      '--brand-light-yellow': accent,
      '--brand-lighter-yellow': mix(accent, 24, 'white'),
    }),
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

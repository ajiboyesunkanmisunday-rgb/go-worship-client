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
 * The colours public pages use. A template with a layout of its own also brings
 * its colours; the others use the brand's.
 */
export function themeColours(
  design: TemplateDesign | undefined,
  brand: { primaryColor?: string; accentColor?: string } | undefined
): { primary: string; accent: string } {
  const own = design && design.layout !== 'classic' ? design : undefined;
  return {
    primary: own?.primary ?? brand?.primaryColor ?? '#263C87',
    accent: own?.accent ?? brand?.accentColor ?? '#FAA320',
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

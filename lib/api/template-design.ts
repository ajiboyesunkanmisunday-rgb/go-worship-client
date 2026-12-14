export type TemplateLayout = 'classic' | 'mosaic' | 'stacked' | 'magazine' | 'journey' | 'studio' | 'horizon';

export type TemplateDesign = {
  layout: TemplateLayout;
  primary?: string;
  accent?: string;
  font?: string;
  radius?: string;
  /** Colours chosen for this template; they come before the brand's. */
  colours?: SiteColours;
};

export type TemplateText = {
  eyebrow?: string;
  title?: string;
  description?: string;
  features: Array<{ title: string; description: string }>;
};

import { savedColours, type SiteColours } from '../site-colours.ts';

type R = Record<string, unknown>;

const LAYOUTS: Record<string, TemplateLayout> = {
  mosaic: 'mosaic',
  stacked: 'stacked',
  magazine: 'magazine',
  journey: 'journey',
  studio: 'studio',
  'platform-studio': 'studio',
  horizon: 'horizon',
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
  const colours = savedColours(content);
  return {
    ...(Object.keys(colours).length > 0 && { colours }),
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
    hint: 'The public pages visitors see before signing in. A color chosen in the template is used first. Page background, card and text colors take effect once changed.',
    fields: [
      { key: 'secondaryColor', label: 'Landing page color' },
      { key: 'accentColor', label: 'Landing page accent' },
      { key: 'backgroundColor', label: 'Page background' },
      { key: 'surfaceColor', label: 'Cards' },
      { key: 'textColor', label: 'Headings' },
      { key: 'mutedTextColor', label: 'Body text' },
    ],
  },
] as const;

export const OTHER_COLOURS = {
  title: 'Other colors',
  hint: 'Saved with the brand. This website does not use them yet.',
  fields: [
    { key: 'borderColor', label: 'Border' },
    { key: 'successColor', label: 'Success' },
    { key: 'warningColor', label: 'Warning' },
    { key: 'errorColor', label: 'Error' },
  ],
} as const;

/** The colors of the public pages: the template's chosen ones, else the brand's, else the template's own. */
export function themeColours(
  design: TemplateDesign | undefined,
  brand: { secondaryColor?: string; accentColor?: string } | undefined
): { primary: string; accent: string } {
  return {
    primary: design?.colours?.primary ?? matching(brand?.secondaryColor, COLOUR) ?? design?.primary ?? '#263C87',
    accent: design?.colours?.accent ?? matching(brand?.accentColor, COLOUR) ?? design?.accent ?? '#FAA320',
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

function landingView(content: unknown, audience: TemplateAudience): R {
  const { platformLanding, tenantLanding } = object(object(content).views);
  return object(
    audience === 'platform' ? platformLanding ?? tenantLanding : tenantLanding ?? platformLanding
  );
}

/** Template wording with its name placeholders filled in, or undefined when there is none. */
const filler = (name: string) => (value: unknown) =>
  typeof value === 'string' && value ? value.replace(/\{\{(tenantName|brandName)\}\}/g, name) : undefined;

/** The wording of a template's own pages. `actions` is left for the caller to turn into links. */
export function templatePageText(content: unknown, name: string) {
  const fill = filler(name);
  return Object.entries(object(object(object(content).views).pages)).flatMap(([slug, raw]) => {
    const page = object(raw);
    const title = fill(page.title);
    if (!title) return [];
    const paragraphs = Array.isArray(page.paragraphs) ? page.paragraphs.flatMap((text) => fill(text) ?? []) : [];
    return [{ slug, title, description: fill(page.description), paragraphs, actions: page.actions }];
  });
}

/** The home page wording in a template. */
export function templateText(content: unknown, name: string, audience: TemplateAudience): TemplateText {
  const landing = landingView(content, audience);
  const hero = object(landing.hero);
  const fill = filler(name);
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

export type LandingLink = { label: string; route: string };

/** What a template puts on its home page below the headline and features. */
export type LandingContent = {
  detailsTitle?: string;
  actions: LandingLink[];
  sections: Array<{
    eyebrow?: string;
    title: string;
    paragraphs: string[];
    cards: Array<{ title: string; description: string; link?: LandingLink }>;
    actions: LandingLink[];
  }>;
  faqTitle?: string;
  faqs: Array<{ question: string; answer: string }>;
  nextSteps?: { eyebrow?: string; title: string; description?: string; actions: LandingLink[] };
};

const objects = (value: unknown): R[] => (Array.isArray(value) ? value.map(object) : []);

/** `links` keeps only those that lead somewhere on this website. */
export function landingContent(
  content: unknown,
  name: string,
  audience: TemplateAudience,
  links: (raw: unknown) => LandingLink[]
): LandingContent {
  const landing = landingView(content, audience);
  const fill = filler(name);
  const next = object(landing.nextSteps);
  const nextTitle = fill(next.title);

  return {
    detailsTitle: fill(landing.detailsTitle),
    actions: links(landing.actions),
    sections: objects(landing.sections).flatMap((section) => {
      const title = fill(section.title);
      if (!title) return [];
      const paragraphs = Array.isArray(section.paragraphs) ? section.paragraphs : [];
      return [
        {
          eyebrow: fill(section.eyebrow),
          title,
          paragraphs: paragraphs.flatMap((paragraph) => fill(paragraph) ?? []),
          cards: objects(section.cards).flatMap((card) => {
            const cardTitle = fill(card.title);
            return cardTitle
              ? [{ title: cardTitle, description: fill(card.description) ?? '', link: links([card])[0] }]
              : [];
          }),
          actions: links(section.actions),
        },
      ];
    }),
    faqTitle: fill(landing.faqTitle),
    faqs: objects(landing.faqs).flatMap((faq) => {
      const question = fill(faq.question);
      const answer = fill(faq.answer);
      return question && answer ? [{ question, answer }] : [];
    }),
    nextSteps: nextTitle
      ? { eyebrow: fill(next.eyebrow), title: nextTitle, description: fill(next.description), actions: links(next.actions) }
      : undefined,
  };
}

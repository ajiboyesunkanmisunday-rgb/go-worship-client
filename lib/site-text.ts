/*
 * The words the public pages write themselves, around a template's own wording.
 * A template replaces them under `metadata.siteText`: the server holds a church
 * to the structure of its template but leaves the metadata to it.
 */

export type WordKind = 'label' | 'eyebrow' | 'heroTitle' | 'heroText' | 'title' | 'text';
export type WordAudience = 'platform' | 'church';

type Word = {
  name: string;
  kind: WordKind;
  standard: string;
  audience?: WordAudience;
  /** Drawn by these layouts only. */
  layout?: 'classic' | 'horizon';
  /** Where the template has this key, its own wording is shown instead. */
  replacedBy?: string[];
};

const church = { audience: 'church' } as const;
const platform = { audience: 'platform' } as const;
const classic = { audience: 'church', layout: 'classic' } as const;

export const WORDS = {
  'header.signInLabel': { name: 'Header · Sign-in button', kind: 'label', standard: 'Sign in' },
  'header.joinLabel': { name: 'Header · Join button', kind: 'label', standard: 'Join us', ...church },
  'header.createLabel': { name: 'Header · Create account button', kind: 'label', standard: 'Create account', ...platform },
  'header.contactLabel': { name: 'Header · Contact link', kind: 'label', standard: 'Contact us' },
  'hero.signInLabel': { name: 'Top of page · Sign-in button', kind: 'label', standard: 'Sign in to your account' },
  'hero.joinLabel': { name: 'Top of page · Join button', kind: 'label', standard: 'New here? Join us', ...church },
  'intro.welcomeTitle': {
    name: 'Top of page · Welcome heading', kind: 'heroTitle', standard: 'Welcome to', ...classic,
    replacedBy: ['views', 'tenantLanding', 'hero', 'title'],
  },
  'intro.welcomeText': {
    name: 'Top of page · Welcome text', kind: 'heroText', ...classic,
    standard: 'A community of faith, hope, and love. Join us as we worship together and grow in God’s grace.',
    replacedBy: ['views', 'tenantLanding', 'hero', 'description'],
  },
  'intro.platformEyebrow': {
    name: 'Top of page · Small heading', kind: 'eyebrow', standard: 'THE CONNECTED CHURCH PLATFORM', ...platform,
    replacedBy: ['views', 'platformLanding', 'hero', 'eyebrow'],
  },
  'intro.platformTitle': {
    name: 'Top of page · Title', kind: 'heroTitle', standard: 'The platform behind a more connected church.', ...platform,
    replacedBy: ['views', 'platformLanding', 'hero', 'title'],
  },
  'intro.platformText': {
    name: 'Top of page · Description', kind: 'heroText', ...platform,
    standard:
      'Give your team a clearer way to coordinate people, events, communications and giving — while each church keeps its own identity.',
    replacedBy: ['views', 'platformLanding', 'hero', 'description'],
  },
  'highlights.communityTitle': { name: 'Highlights · First title', kind: 'title', standard: 'Growing Together', ...classic },
  'highlights.communityLabel': { name: 'Highlights · First caption', kind: 'label', standard: 'Community', ...classic },
  'highlights.worshipTitle': { name: 'Highlights · Second title', kind: 'title', standard: 'Every Week', ...classic },
  'highlights.worshipLabel': { name: 'Highlights · Second caption', kind: 'label', standard: 'Worship', ...classic },
  'highlights.eventsTitle': { name: 'Highlights · Third title', kind: 'title', standard: 'All Year Long', ...classic },
  'highlights.eventsLabel': { name: 'Highlights · Third caption', kind: 'label', standard: 'Events', ...classic },
  'highlights.locationTitle': { name: 'Highlights · Fourth title', kind: 'title', standard: 'Near You', ...classic },
  'highlights.locationLabel': { name: 'Highlights · Fourth caption', kind: 'label', standard: 'Location', ...classic },
  'features.eyebrow': { name: 'Features · Small heading', kind: 'eyebrow', standard: 'Platform capabilities', ...platform },
  'events.eyebrow': { name: 'Events · Small heading', kind: 'eyebrow', standard: 'What’s Coming Up', ...church },
  'events.title': { name: 'Events · Title', kind: 'title', standard: 'Upcoming Events', ...church },
  'events.text': { name: 'Events · Description', kind: 'text', standard: 'Come gather with us. Everyone is welcome.', ...church },
  'events.registerLabel': { name: 'Events · Register button', kind: 'label', standard: 'Sign in to register', ...church },
  'giving.eyebrow': { name: 'Giving · Small heading', kind: 'eyebrow', standard: 'Generosity', audience: 'church', layout: 'horizon' },
  'giving.title': { name: 'Giving · Title', kind: 'title', standard: 'Give online', ...church },
  'giving.text': {
    name: 'Giving · Description', kind: 'text', ...church,
    standard: 'Support our ministry and help us grow God’s kingdom together.',
  },
  'giving.label': { name: 'Giving · Button', kind: 'label', standard: 'Sign in to give', ...church },
  'pages.moreTitle': { name: 'Page foot · Other pages heading', kind: 'eyebrow', standard: 'Keep exploring' },
  'footer.headline': {
    name: 'Footer · Headline', kind: 'title', standard: 'Stay connected with {{tenantName}}.',
    replacedBy: ['applicationShell', 'footer', 'headline'],
  },
  'footer.contactLabel': { name: 'Footer · Contact button', kind: 'label', standard: 'Contact us' },
  'footer.signInLabel': { name: 'Footer · Sign-in button', kind: 'label', standard: 'Sign in' },
  'footer.exploreTitle': { name: 'Footer · First column heading', kind: 'eyebrow', standard: 'Explore' },
  'footer.helpTitle': { name: 'Footer · Second column heading', kind: 'eyebrow', standard: 'Help' },
  'footer.reachTitle': { name: 'Footer · Contact column heading', kind: 'eyebrow', standard: 'Get in touch' },
  'footer.homeLabel': { name: 'Footer · Home link', kind: 'label', standard: 'Home' },
  'footer.supportLabel': { name: 'Footer · Support link', kind: 'label', standard: 'Support' },
  'footer.termsLabel': { name: 'Footer · Terms link', kind: 'label', standard: 'Terms' },
  'footer.privacyLabel': { name: 'Footer · Privacy link', kind: 'label', standard: 'Privacy' },
  'footer.documentationLabel': { name: 'Footer · Documentation link', kind: 'label', standard: 'Documentation' },
  'footer.downloadsLabel': { name: 'Footer · Downloads link', kind: 'label', standard: 'Downloads' },
  'footer.rights': { name: 'Footer · Rights notice', kind: 'text', standard: 'All rights reserved.' },
} satisfies Record<string, Word>;

export type WordKey = keyof typeof WORDS;

const fill = (text: string, name: string) => text.replace(/\{\{(tenantName|brandName)\}\}/g, name);

/** The words a template saved, with its name placeholders filled in. */
export function savedWords(content: unknown, name: string): Record<string, string> {
  const metadata = (content as { metadata?: { siteText?: unknown } } | null | undefined)?.metadata;
  const saved = metadata?.siteText;
  if (!saved || typeof saved !== 'object') return {};
  return Object.fromEntries(
    Object.entries(saved).flatMap(([key, value]) => (typeof value === 'string' ? [[key, fill(value, name)]] : []))
  );
}

/** Looks a word up: what the template saved, else the standard wording. */
export function siteWords(saved: Record<string, string> | undefined, name: string) {
  return (key: WordKey): string => saved?.[key] || fill(WORDS[key].standard, name);
}

function has(content: unknown, path: string[]): boolean {
  let value = content;
  for (const key of path) value = (value as Record<string, unknown> | undefined)?.[key];
  return typeof value === 'string';
}

export type WordEntry = { key: string; name: string; kind: WordKind; standard: string };

/** The words this template's pages can show, for its editor. */
export function wordEntries(content: unknown, audience: WordAudience, layout: string): WordEntry[] {
  return Object.entries(WORDS as Record<string, Word>)
    .filter(
      ([, word]) =>
        (!word.audience || word.audience === audience) &&
        (!word.layout || word.layout === layout) &&
        !(word.replacedBy && has(content, word.replacedBy))
    )
    .map(([key, { name, kind, standard }]) => ({ key, name, kind, standard }));
}

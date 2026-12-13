type R = Record<string, unknown>;

export type TextField = {
  /** Keys from the template's root to the value. */
  path: string[];
  name: string;
  value: string;
  limit: number;
  lines: number;
  /** For a saved word: what shows while it is empty. */
  standard?: string;
};

/** A word the pages write themselves, saved under `metadata.siteText`. */
export type ExtraText = { key: string; name: string; kind: string; standard: string };

/* Settings and addresses; every other string in a template is wording, whatever a later template calls it. */
const SETTINGS = /^(route|href|url|src|image|icon|slug|id|key|code|type|identitySource|layout|variant|style|target|action|component|theme|colou?r)$/i;
const ADDRESS = /^(https?:|data:|\/|#[0-9a-f]{3,8}$)/i;

const isWording = (key: string, value: string) => !SETTINGS.test(key) && !ADDRESS.test(value);

const NAMES: Record<string, string> = {
  answer: 'Answer',
  description: 'Description',
  detailsTitle: 'Features heading',
  eyebrow: 'Small heading',
  faqTitle: 'Questions heading',
  headline: 'Headline',
  label: 'Label',
  question: 'Question',
  railText: 'Side text',
  text: 'Text',
  title: 'Title',
};

/** What one entry of a list is called. */
const ENTRIES: Record<string, string> = {
  actions: 'Button',
  cards: 'Card',
  faqs: 'Question',
  features: 'Feature',
  links: 'Link',
  navigation: 'Menu item',
  paragraphs: 'Paragraph',
  sections: 'Section',
};

const GROUPS: Record<string, string> = {
  footer: 'Footer',
  hero: 'Top of page',
  nextSteps: 'Closing invitation',
};

type Rule = { limit: number; lines: number };

/* The limits the server holds a template's wording to, by the kind of field. */
const RULES: Record<string, Rule> = {
  label: { limit: 48, lines: 2 },
  eyebrow: { limit: 100, lines: 3 },
  heroTitle: { limit: 120, lines: 6 },
  title: { limit: 160, lines: 6 },
  long: { limit: 3000, lines: 80 },
  heroText: { limit: 400, lines: 14 },
  text: { limit: 600, lines: 14 },
};

function kindOf(path: string[], key: string): string {
  const inHero = path.includes('hero');
  if (key === 'label') return 'label';
  if (key === 'eyebrow' || key === 'railText') return 'eyebrow';
  if (key === 'title' || key === 'headline' || key.endsWith('Title')) return inHero ? 'heroTitle' : 'title';
  if (key === 'paragraphs' || key === 'answer') return 'long';
  return inHero ? 'heroText' : 'text';
}

/** A template may tighten the limits of one of its fields, never widen them. */
function rule(content: unknown, path: string[], kind: string): Rule {
  const limits = (content as { metadata?: { visualTextLimits?: R } } | null)?.metadata?.visualTextLimits;
  const own = limits?.[`/${path.join('/')}`] as { maxCharacters?: unknown; maxLines?: unknown } | undefined;
  const narrow = (standard: number, value: unknown) =>
    Number.isInteger(value) && (value as number) > 0 ? Math.min(standard, value as number) : standard;
  return { limit: narrow(RULES[kind].limit, own?.maxCharacters), lines: narrow(RULES[kind].lines, own?.maxLines) };
}

function fieldName(path: string[]): string {
  const parts: string[] = [];
  path.forEach((key, i) => {
    const next = path[i + 1];
    if (ENTRIES[key] && next !== undefined && /^\d+$/.test(next)) parts.push(`${ENTRIES[key]} ${Number(next) + 1}`);
    else if (GROUPS[key]) parts.push(GROUPS[key]);
    else if (NAMES[key]) parts.push(NAMES[key]);
  });
  return parts.join(' · ');
}

const isObject = (value: unknown): value is R => !!value && typeof value === 'object' && !Array.isArray(value);

/**
 * Every piece of wording in a template's pages, menu and footer, then the
 * `extras`, in a stable order. Editing a value does not move any field.
 */
export function textFields(content: unknown, extras: ExtraText[] = []): TextField[] {
  const fields: TextField[] = [];
  const walk = (value: unknown, path: string[], key: string) => {
    if (typeof value === 'string') {
      if (isWording(key, value)) fields.push({ path, name: fieldName(path), value, ...rule(content, path, kindOf(path, key)) });
    } else if (Array.isArray(value)) {
      // The entries of a list of paragraphs take the list's key.
      value.forEach((entry, i) => walk(entry, [...path, String(i)], key));
    } else if (isObject(value)) {
      Object.entries(value).forEach(([child, entry]) => walk(entry, [...path, child], child));
    }
  };
  const root = isObject(content) ? content : {};
  const shell = isObject(root.applicationShell) ? root.applicationShell : {};
  walk(root.views, ['views'], 'views');
  walk(shell.navigation, ['applicationShell', 'navigation'], 'navigation');
  walk(shell.footer, ['applicationShell', 'footer'], 'footer');

  const saved = isObject(root.metadata) && isObject(root.metadata.siteText) ? root.metadata.siteText : {};
  for (const { key, name, kind, standard } of extras) {
    const path = ['metadata', 'siteText', key];
    const value = saved[key];
    fields.push({ path, name, standard, value: typeof value === 'string' ? value : standard, ...rule(content, path, kind) });
  }
  return fields;
}

function assign(content: unknown, path: string[], value: string): void {
  let target = content as R;
  for (const key of path.slice(0, -1)) target = (target[key] ??= {}) as R;
  target[path[path.length - 1]] = value;
}

/** A copy of the template with one piece of wording replaced. */
export function setText<T>(content: T, path: string[], value: string): T {
  const copy = structuredClone(content);
  assign(copy, path, value);
  return copy;
}

/*
 * A preview has to know which field a clicked piece of text came from. Each
 * value is followed by its field number written in characters that take no
 * width, so it survives however the page arranges the text.
 */
const EDGE = '⁣';
const ZERO = '​';
const ONE = '‌';
const MARK = new RegExp(`${EDGE}([${ZERO}${ONE}]+)${EDGE}`, 'g');

const mark = (index: number) =>
  EDGE + index.toString(2).replace(/0/g, ZERO).replace(/1/g, ONE) + EDGE;

/**
 * The template with each non-empty field tagged with its position in `textFields`.
 * Field `keep` is tagged even when empty, so what is being typed stays on the page.
 */
export function markText<T>(content: T, keep?: number, extras?: ExtraText[]): T {
  const copy = structuredClone(content);
  textFields(content, extras).forEach((field, i) => {
    const shown = field.value || field.standard || '';
    if (shown || i === keep) assign(copy, field.path, shown + mark(i));
  });
  return copy;
}

/** Characters as the server counts them: an emoji is one. */
export const textLength = (value: string): number => [...value].length;

/**
 * The fields the server would refuse. A template that declares the text policy
 * is checked whole; on any other only what has `changed` is held to it.
 */
export function textProblems(content: unknown, fields: TextField[], changed: (index: number) => boolean): string[] {
  const whole = (content as { metadata?: R } | null)?.metadata?.visualTextPolicyVersion === 1;
  return fields.flatMap((field, i) =>
    (whole || changed(i)) && textLength(field.value) > field.limit
      ? [`${field.name}: use ${field.limit} characters or fewer.`]
      : []
  );
}

/** Drops saved words that only repeat the standard wording, or were left empty. */
export function tidyWords<T>(content: T, extras: ExtraText[]): T {
  const copy = structuredClone(content) as { metadata?: { siteText?: Record<string, unknown> } };
  const saved = copy.metadata?.siteText;
  if (!saved) return copy as T;
  for (const { key, standard } of extras) {
    if (saved[key] === '' || saved[key] === standard) delete saved[key];
  }
  if (Object.keys(saved).length === 0) delete copy.metadata!.siteText;
  return copy as T;
}

/** The field numbers tagged in a piece of rendered text. */
export function markedFields(text: string): number[] {
  return Array.from(text.matchAll(MARK), (match) =>
    parseInt(match[1].replaceAll(ZERO, '0').replaceAll(ONE, '1'), 2)
  );
}

/** The next patch version after `version` that no template with the same code uses. */
export function nextTemplateVersion(version: string, taken: string[]): string {
  const [major = 1, minor = 0, patch = 0] = version.split('.').map((part) => parseInt(part, 10) || 0);
  let next = patch + 1;
  while (taken.includes(`${major}.${minor}.${next}`)) next += 1;
  return `${major}.${minor}.${next}`;
}

export type EditableTemplate = {
  id?: string;
  name?: string;
  code?: string;
  templateType?: string;
  templateVersion?: string;
  schemaVersion?: string;
  defaultThemeMode?: string;
  status?: string;
  source?: string;
  description?: string;
  publishedAt?: string;
};

/** Unpublishing returns a template to DRAFT but keeps `publishedAt`, so that status wins. */
const isDraft = (template: EditableTemplate): boolean => /^draft$/i.test(template.status ?? '');

export const isPublishedTemplate = (template: EditableTemplate): boolean =>
  !isDraft(template) && (/published/i.test(template.status ?? '') || !!template.publishedAt);

/** A published or archived template cannot be changed, so an edit to one becomes a new draft. */
export const needsNewVersion = (template: EditableTemplate): boolean =>
  !isDraft(template) && (/published|archived|active/i.test(template.status ?? '') || !!template.publishedAt);

/** The number a new version of `template` takes among the installed templates. */
export const newVersionNumber = (template: EditableTemplate, siblings: EditableTemplate[]): string =>
  nextTemplateVersion(
    template.templateVersion ?? '1.0.0',
    siblings.filter((other) => other.code === template.code).map((other) => other.templateVersion ?? '')
  );

/**
 * What to send to save edited wording: the draft itself, or a new version of a
 * published template. `siblings` are the templates already installed.
 */
export function textDraft(
  template: EditableTemplate,
  content: Record<string, unknown>,
  siblings: EditableTemplate[],
  defaultSource: string
) {
  const isNewVersion = needsNewVersion(template);
  const templateVersion = isNewVersion ? newVersionNumber(template, siblings) : template.templateVersion;
  const schemaVersion = template.schemaVersion ?? content.schemaVersion;
  return {
    isNewVersion,
    metadata: {
      name: template.name,
      code: template.code,
      templateType: template.templateType,
      templateVersion,
      schemaVersion,
      defaultThemeMode: template.defaultThemeMode ?? 'LIGHT',
      source: template.source ?? defaultSource,
      description: template.description,
      defaultTemplate: false,
    },
    content: { ...content, templateCode: template.code, templateType: template.templateType, schemaVersion },
  };
}

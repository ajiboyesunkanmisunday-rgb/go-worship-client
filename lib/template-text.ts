type R = Record<string, unknown>;

export type TextField = {
  /** Keys from the template's root to the value. */
  path: string[];
  name: string;
  value: string;
  limit: number;
};

/** Keys of a template that hold wording a visitor reads. Routes, colors and images are left alone. */
const WORDING = new Set([
  'answer',
  'description',
  'detailsTitle',
  'eyebrow',
  'faqTitle',
  'headline',
  'label',
  'paragraphs',
  'question',
  'railText',
  'text',
  'title',
]);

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

function lengthLimit(path: string[], key: string): number {
  const inHero = path.includes('hero');
  if (key === 'label') return 48;
  if (key === 'eyebrow' || key === 'railText') return 100;
  if (key === 'title' || key === 'headline' || key.endsWith('Title')) return inHero ? 120 : 160;
  if (key === 'paragraphs' || key === 'answer') return 3000;
  return inHero ? 400 : 600;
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
 * Every piece of wording in a template's pages, menu and footer, in a stable
 * order. Editing a value does not move any field.
 */
export function textFields(content: unknown): TextField[] {
  const fields: TextField[] = [];
  const walk = (value: unknown, path: string[], key: string) => {
    if (typeof value === 'string') {
      if (WORDING.has(key)) fields.push({ path, name: fieldName(path), value, limit: lengthLimit(path, key) });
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
  return fields;
}

function assign(content: unknown, path: string[], value: string): void {
  let target = content as R;
  for (const key of path.slice(0, -1)) target = target[key] as R;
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
export function markText<T>(content: T, keep?: number): T {
  const copy = structuredClone(content);
  textFields(content).forEach((field, i) => {
    if (field.value || i === keep) assign(copy, field.path, field.value + mark(i));
  });
  return copy;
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

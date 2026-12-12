/** Reads typed or imported template JSON, rejecting anything that is not a template. */
export function parseTemplateContent(source: string): Record<string, unknown> {
  const isObject = (value: unknown): value is Record<string, unknown> =>
    !!value && typeof value === 'object' && !Array.isArray(value);
  let parsed: unknown;
  try {
    parsed = JSON.parse(source);
  } catch {
    throw new Error('The template data is not valid JSON.');
  }
  if (!isObject(parsed) || !['designTokens', 'applicationShell', 'views'].every((key) => isObject(parsed[key]))) {
    throw new Error('The template data must include designTokens, applicationShell and views.');
  }
  return parsed;
}

export type TemplateFile = {
  /** The template, laid out for editing. */
  text: string;
  code: string;
  templateType: 'WEB' | 'MOBILE' | 'HYBRID';
  schemaVersion: string;
  templateVersion?: string;
  name?: string;
  description?: string;
  audience?: 'TENANT' | 'SYSTEM_OWNER';
};

const CONTENT_KEYS = [
  'schemaVersion',
  'templateCode',
  'templateType',
  'designTokens',
  'applicationShell',
  'views',
  'responsiveRules',
  'metadata',
];

const VERSION = /^\d+\.\d+(?:\.\d+)?$/;

/** Reads a template file, rejecting one the API would not accept as a template. */
export function readTemplateFile(source: string): TemplateFile {
  const content = parseTemplateContent(source);
  for (const key of ['designTokens', 'applicationShell', 'views']) {
    if (!Object.keys(content[key] as object).length) throw new Error(`The file’s ${key} section is empty.`);
  }
  const unknown = Object.keys(content).find((key) => !CONTENT_KEYS.includes(key));
  if (unknown) throw new Error(`The file has a field templates do not use: ${unknown}.`);
  const { templateCode, templateType, schemaVersion } = content;
  if (typeof templateCode !== 'string' || !/^[A-Z][A-Z0-9_]{0,79}$/.test(templateCode)) {
    throw new Error('The file needs a templateCode of up to 80 capital letters, digits and underscores.');
  }
  if (templateType !== 'WEB' && templateType !== 'MOBILE' && templateType !== 'HYBRID') {
    throw new Error('The file needs a templateType of WEB, MOBILE or HYBRID.');
  }
  if (typeof schemaVersion !== 'string' || !VERSION.test(schemaVersion)) {
    throw new Error('The file needs a schemaVersion such as 1.0.0.');
  }

  const metadata = (content['metadata'] ?? {}) as Record<string, unknown>;
  const word = (key: string, limit: number) => {
    const value = metadata[key];
    return typeof value === 'string' && value.trim() ? value.trim().slice(0, limit) : undefined;
  };
  const { audience, templateVersion } = metadata;
  if (audience !== undefined && audience !== 'TENANT' && audience !== 'SYSTEM_OWNER') {
    throw new Error('The file’s audience must be TENANT or SYSTEM_OWNER.');
  }
  if (templateVersion !== undefined && (typeof templateVersion !== 'string' || !VERSION.test(templateVersion))) {
    throw new Error('The file’s templateVersion must be a number such as 1.0.0.');
  }

  return {
    text: JSON.stringify(content, null, 2),
    code: templateCode,
    templateType,
    schemaVersion,
    templateVersion,
    name: word('draftName', 120),
    description: word('description', 500),
    audience,
  };
}

/** A saved template takes content only from a file with its own code and type. */
export function requireSameTemplate(file: TemplateFile, template: { code?: string; templateType?: string }): void {
  if ((template.code && file.code !== template.code) || (template.templateType && file.templateType !== template.templateType)) {
    throw new Error(`This file is for a different template (${file.code}, ${file.templateType}). Add it as a new template instead.`);
  }
}

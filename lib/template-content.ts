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

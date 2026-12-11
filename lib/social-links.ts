/** Social links are edited as one `Label=https://address` per line. */
export function socialToText(social: Record<string, string> | undefined): string {
  return Object.entries(social ?? {})
    .map(([name, url]) => `${name}=${url}`)
    .join('\n');
}

export function textToSocial(text: string): Record<string, string> {
  const social: Record<string, string> = {};
  for (const row of text.split('\n').filter((line) => line.trim())) {
    const split = row.indexOf('=');
    if (split < 1) throw new Error('Use one Label=https://address social link per line.');
    social[row.slice(0, split).trim()] = row.slice(split + 1).trim();
  }
  return social;
}

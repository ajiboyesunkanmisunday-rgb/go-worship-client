/** A number or phone number, which a leading sign does not turn into a formula. */
const PLAIN_SIGNED = /^[+-][\d\s().,%-]*$/;

/**
 * A quoted CSV cell. Spreadsheets run text that starts like a formula, so such
 * text is kept as text with a leading apostrophe.
 */
export function csvCell(value: unknown): string {
  const text = String(value ?? '');
  const formula = /^[=@\t\r]/.test(text) || (/^[+-]/.test(text) && !PLAIN_SIGNED.test(text));
  return `"${(formula ? `'${text}` : text).replace(/"/g, '""')}"`;
}

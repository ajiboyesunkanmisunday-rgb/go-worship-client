/* Whether wording stays inside its place on a drawn page, within the line limit the server's editor uses. */

import { markedFields, type TextField } from './template-text.ts';

/** `body` holds a page drawn from marked content; `check` names the fields to measure. */
export function fitIssues(body: HTMLElement, fields: TextField[], check: Set<number>, width: number): string[] {
  const page = body.ownerDocument;
  const walker = page.createTreeWalker(body, NodeFilter.SHOW_TEXT);
  const issues: string[] = [];

  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const element = node.parentElement;
    if (!element) continue;
    for (const index of markedFields(node.textContent ?? '')) {
      if (!check.has(index)) continue;
      const range = page.createRange();
      range.selectNodeContents(node);
      // One rectangle per line box; text hidden at this width has none.
      const lines = new Set(
        [...range.getClientRects()].filter((box) => box.width > 0).map((box) => Math.round(box.top))
      ).size;
      const clipped = element.clientWidth > 0 && element.scrollWidth > element.clientWidth + 2;
      const { name, lines: limit } = fields[index];
      if (lines > limit) issues.push(`${name}: takes ${lines} lines at ${width}px; use ${limit} or fewer.`);
      else if (lines > 0 && clipped) issues.push(`${name}: is cut off at ${width}px. Use shorter words.`);
    }
  }
  return issues;
}

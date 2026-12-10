import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const app = fileURLToPath(new URL('../app', import.meta.url));
const modals = join(app, '@modal');

const folders = (dir) =>
  existsSync(dir) ? readdirSync(dir, { withFileTypes: true }).filter((e) => e.isDirectory()) : [];

/** Names of the fixed pages directly under a route, looking through route groups. */
const fixedPages = (dir) =>
  folders(dir).flatMap(({ name }) => {
    if (name.startsWith('(')) return fixedPages(join(dir, name));
    if (name.startsWith('[') || name.startsWith('@')) return [];
    return existsSync(join(dir, name, 'page.tsx')) ? [name] : [];
  });

const dynamicModals = (dir) =>
  folders(dir).flatMap(({ name }) => {
    const child = join(dir, name);
    return name.startsWith('[') ? [child] : dynamicModals(child);
  });

// A pop-up route such as givings/[id] also captures links to givings/give.
test('no pop-up route captures the link to a fixed page beside it', () => {
  const captured = dynamicModals(modals).flatMap((modal) => {
    const parent = join(modal, '..');
    const route = join(app, relative(modals, parent).replaceAll('(.)', ''));
    return fixedPages(route)
      .filter((page) => !existsSync(join(parent, page, 'page.tsx')))
      .map((page) => `${relative(app, route)}/${page}`);
  });

  assert.deepEqual(captured, []);
});

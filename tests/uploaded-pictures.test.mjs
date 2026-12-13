import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

const files = ['../app/', '../components/'].flatMap((folder) =>
  readdirSync(new URL(folder, import.meta.url), { recursive: true })
    .filter((file) => file.endsWith('.tsx'))
    .map((file) => new URL(`${folder}${file}`, import.meta.url))
);

// Uploaded pictures have full web addresses, which the image optimiser refuses.
test('next/image loads pictures chosen at run time directly', () => {
  for (const file of files) {
    const source = readFileSync(file, 'utf8');
    const name = source.match(/import (\w+) from 'next\/image'/)?.[1];
    if (!name) continue;
    for (const [tag] of source.matchAll(new RegExp(`<${name}\\b[\\s\\S]*?/>`, 'g'))) {
      if (/\ssrc=\{/.test(tag)) assert.match(tag, /\sunoptimized\b/, `${file.pathname}\n${tag}`);
    }
  }
});

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(path, 'utf8');

test('invoices are asked for one page at a time', () => {
  assert.match(read('lib/api/tenant.ts'), /\/tenant\/billing\/invoices\?page=\$\{page\}&size=\$\{size\}/);
  assert.match(read('components/ministry/settings-content.tsx'), /<Pager\s+page=\{invoicePage\}/);
});

test('an emailed invoice is sent again when asked for again', () => {
  assert.match(read('lib/api/tenant.ts'), /\/email\?resend=true/);
});

test('invoice details take no card details', () => {
  assert.doesNotMatch(read('components/ministry/invoice-details.tsx'), /<input|checkout|token/i);
});

test('only an open or overdue invoice offers payment', () => {
  const page = readFileSync('components/ministry/settings-content.tsx', 'utf8');
  assert.match(page, /\(inv\.status === 'OPEN' \|\| inv\.status === 'PAST_DUE'\) && \(/);
});

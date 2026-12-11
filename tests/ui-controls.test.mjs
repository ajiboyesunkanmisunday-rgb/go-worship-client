import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(path, 'utf8');

test('small buttons keep space between the label and the edge', () => {
  assert.match(read('components/ui/button.tsx'), /sm: cn\(\s*'[^']*\bpx-4\b/);
});

test('the church menu keeps only one section open', () => {
  assert.match(read('components/ministry/portal-shell.tsx'), /open === idx \? null : idx/);
});

test('the floating chat button does not cover the end of a church page', () => {
  assert.match(read('components/ministry/portal-shell.tsx'), /<main className="[^"]*\bpb-24\b/);
});

test('a tenant opens in a pop-up over the list of tenants', () => {
  const list = readFileSync('app/system/(portal)/tenants/page.tsx', 'utf8');
  assert.match(list, /<TenantDialog id=\{id\}/);
  assert.doesNotMatch(list, /href=\{?`\/system\/tenants\/\$\{t\.id\}/);
});

test('long values wrap inside the audit log details', () => {
  for (const portal of ['system', 'ministry']) {
    const page = read(`app/${portal}/(portal)/audit-logs/page.tsx`);
    assert.match(page, /<div className="min-w-0 break-words">\s*<p[^>]*>\{label\}/);
  }
  assert.match(read('app/system/(portal)/audit-logs/page.tsx'), /<div key=\{k\} className="min-w-0 break-words">/);
});

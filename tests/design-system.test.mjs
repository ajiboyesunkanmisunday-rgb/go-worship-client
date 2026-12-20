import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const PUBLIC = [
  'components/landing',
  'components/church',
  'components/checkout',
  'components/auth/wizard-shell.tsx',
  'components/shared/published-page.tsx',
  'components/system/plan-card.tsx',
  'app/documentation',
  'app/plans',
  'app/downloads',
  'app/contact',
  'app/privacy',
  'app/terms',
  'app/api',
];

function sources(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (PUBLIC.some((prefix) => path.startsWith(prefix))) return [];
    if (entry.isDirectory()) return sources(path);
    return path.endsWith('.tsx') ? [path] : [];
  });
}

const files = [...sources('app'), ...sources('components')];
const lines = (file) => readFileSync(file, 'utf8').split('\n').map((text, index) => ({ text, at: `${file}:${index + 1}` }));
const offenders = (test) => files.flatMap((file) => lines(file).filter(({ text }) => test(text)).map(({ at }) => at));

test('every page title uses the shared title size', () => {
  assert.deepEqual(
    offenders((text) => /<h1 className="/.test(text) && !/<h1 className="text-page-title\b/.test(text)),
    []
  );
  assert.deepEqual(offenders((text) => /<h1 className="[^"]*text-\[\d+px\]/.test(text)), []);
});

test('section headings take their size from the shared scale', () => {
  assert.deepEqual(offenders((text) => /<h2 className="[^"]*\btext-\[\d+px\]/.test(text)), []);
});

test('the application uses one typeface', () => {
  assert.deepEqual(offenders((text) => /\bfont-poppins\b/.test(text)), []);
});

test('the shared type scale and surface are defined once', () => {
  const css = readFileSync('app/globals.css', 'utf8');
  for (const name of ['text-page-title', 'text-page-subtitle', 'text-section-title', 'text-card-title', 'surface']) {
    assert.equal(css.split(`@utility ${name} `).length, 2, name);
  }
});

test('every table in the application is the shared grid table', () => {
  const stray = files.filter((file) => /<table\b(?![^>]*grid-table)(?=[^>]*[\s=])/.test(readFileSync(file, 'utf8')));
  assert.deepEqual(stray, []);
  assert.deepEqual(offenders((text) => /<t[hd]\b[^>]*className="[^"]*\b(?:px|py|pb|pt)-/.test(text)), []);
});

test('cards describe their action in plain words, not "Click here"', () => {
  assert.deepEqual(offenders((text) => /Click here/i.test(text)), []);
});

test('dashboard section subtitles are defined once', () => {
  assert.deepEqual(offenders((text) => /const SECTION_SUBTITLES\b/.test(text)), []);
  assert.match(readFileSync('lib/dashboard-text.ts', 'utf8'), /export const SECTION_SUBTITLES/);
});

test('the platform dashboard groups its sections under tabs', () => {
  const source = readFileSync('components/system/dashboard.tsx', 'utf8');
  assert.match(source, /<StackTabs/);
  assert.match(source, /SECTION_AREA/);
});

test('the church and platform menus keep incoming mail apart from outgoing broadcasts', () => {
  for (const file of ['components/ministry/portal-shell.tsx', 'components/system/portal-shell.tsx']) {
    const source = readFileSync(file, 'utf8');
    assert.match(source, /label: 'INBOX'/, file);
    assert.match(source, /label: 'OUTREACH'/, file);
    assert.doesNotMatch(source, /label: 'COMMUNICATIONS'/, file);
  }
});

test('form controls and labels use the shared field styles', () => {
  assert.deepEqual(offenders((text) => /border-\[#(?:ddd|d9dce5)\]/.test(text) && /focus:border-brand-blue/.test(text)), []);
  assert.deepEqual(offenders((text) => /<label\b[^>]*className="[^"]*text-\[1[2-4]px\] font-medium/.test(text)), []);
  const css = readFileSync('app/globals.css', 'utf8');
  for (const name of ['field-label', 'field-control']) {
    assert.equal(css.split(`@utility ${name} `).length, 2, name);
  }
});

test('table rows turn into labelled cards on a phone', () => {
  const css = readFileSync('app/globals.css', 'utf8');
  assert.match(css, /@media \(max-width: 40rem\)[\s\S]*table\.grid-table td\[data-label\]/);
  assert.match(readFileSync('app/layout.tsx', 'utf8'), /<TableLabels \/>/);
});

test('controls are large enough to tap on a phone', () => {
  const css = readFileSync('app/globals.css', 'utf8');
  assert.match(css, /\.field-control,[\s\S]*min-height: 2\.75rem;[\s\S]*font-size: 1rem;/);
  assert.match(readFileSync('components/ui/button.tsx', 'utf8'), /max-sm:min-h-\[44px\]/);
});

test('empty lists use the shared EmptyState', () => {
  assert.deepEqual(
    offenders((text) => /<p className="[^"]*(?:py-(?:6|8|10)|text-center)[^"]*">No [a-z ]+(?:yet|found|available)\.?<\/p>/i.test(text)),
    []
  );
  assert.ok(!existsSync('components/ui/no-data-placeholder.tsx'));
});

test('confirmations use the shared ConfirmModal, not browser pop-ups or copies', () => {
  assert.deepEqual(offenders((text) => /\b(?:window\.)?confirm\(/.test(text)), []);
  assert.deepEqual(offenders((text) => /^function ConfirmModal\b/.test(text)), []);
  const source = readFileSync('components/shared/confirm-modal.tsx', 'utf8');
  assert.doesNotMatch(source, /[\u{1F300}-\u{1FAFF}]/u);
});

test('icon-only controls in the topbars and row actions show a short label', () => {
  const labelled = {
    'components/ministry/portal-shell.tsx': ['Menu'],
    'components/system/portal-shell.tsx': ['Menu'],
    'components/shared/notifications-bell.tsx': ['Alerts'],
    'components/ministry/settings-content.tsx': ['Edit', 'Delete'],
    'components/system/user-row-menu.tsx': ['Actions'],
    'components/shared/template-card.tsx': ['More'],
    'components/system/plan-card.tsx': ['Edit'],
  };
  for (const [file, words] of Object.entries(labelled)) {
    const source = readFileSync(file, 'utf8');
    for (const word of words) assert.ok(source.includes(`<span className="icon-label">${word}</span>`), `${file}: ${word}`);
  }
  assert.match(readFileSync('components/shared/floating-chat-dock.tsx', 'utf8'), /icon-label">\{open \? 'Close' : 'Chat'\}/);
  const css = readFileSync('app/globals.css', 'utf8');
  for (const name of ['icon-stack', 'icon-label']) assert.equal(css.split(`@utility ${name} `).length, 2, name);
});

test('primary form buttons use the shared Button, not hand-styled ones', () => {
  const PUBLIC_FORMS = ['components/shared/public-contact-form.tsx', 'components/givings/collect-js-form.tsx'];
  const stray = files.filter((file) => {
    if (PUBLIC_FORMS.includes(file)) return false;
    return /<button\b[^>]*className="[^"]*\bbg-brand-blue\b[^"]*\brounded-\[8px\]/.test(readFileSync(file, 'utf8'));
  });
  assert.deepEqual(stray, []);
});

test('long forms end with the pinned FormActions footer', () => {
  for (const file of ['app/sermon-admin/(portal)/live-streams/page.tsx', 'components/system/create-tenant-wizard.tsx']) {
    assert.match(readFileSync(file, 'utf8'), /<FormActions\b/, file);
  }
});

test('outlined buttons use the shared tool-button, not their own border and radius', () => {
  assert.deepEqual(
    offenders((text) => /className="[^"]*border-\[#ddd\][^"]*rounded-\[(?:6|8)px\][^"]*text-\[1[1-4]px\]/.test(text) && !/size-/.test(text)),
    []
  );
});

test('long text forms keep an unsaved draft and drop it on sign-out', () => {
  for (const file of [
    'components/sermon-admin/sermon-form.tsx',
    'components/ministry-admin/event-form.tsx',
    'app/ministry/(portal)/announcements/page.tsx',
    'app/system/(portal)/announcements/page.tsx',
  ]) {
    const source = readFileSync(file, 'utf8');
    assert.match(source, /useFormDraft\(/, file);
    assert.match(source, /<DraftNotice\b/, file);
  }
  assert.match(readFileSync('components/shared/use-sign-out.ts', 'utf8'), /clearAllFormDrafts\(/);
});

test('both portals offer the jump-to-page search', () => {
  for (const file of ['components/ministry/portal-shell.tsx', 'components/system/portal-shell.tsx']) {
    const source = readFileSync(file, 'utf8');
    assert.match(source, /<PageJump groups=\{/, file);
    assert.match(source, /<PageJumpButton\b/, file);
  }
});

test('dashboards work out their date range in the browser, not while rendering on the server', () => {
  for (const file of ['components/system/dashboard.tsx', 'components/ministry/dashboard.tsx']) {
    const source = readFileSync(file, 'utf8');
    assert.match(source, /useLastDaysLabel\(/, file);
    assert.doesNotMatch(source, /new Date\(\)/, file);
  }
});

test('deleting a series or a campus can be undone before the request is sent', () => {
  for (const file of ['app/ministry/(portal)/media/page.tsx', 'components/ministry/settings-content.tsx']) {
    const source = readFileSync(file, 'utf8');
    assert.match(source, /useUndoableDelete\(\)/, file);
    assert.match(source, /undoable\.remove\(/, file);
    assert.match(source, /undoable\.hidden\.has\(/, file);
  }
  const hook = readFileSync('components/shared/use-undoable-delete.ts', 'utf8');
  assert.match(hook, /label: 'Undo'/);
  assert.match(hook, /setTimeout\(run, UNDO_WINDOW_MS\)/);
  assert.match(readFileSync('components/ministry/use-step-up.tsx', 'utf8'), /onCancel/);
});

test('a password reset link works when signed in and ends on the right sign-in', () => {
  assert.doesNotMatch(readFileSync('proxy.ts', 'utf8').split('const MFA_ROUTES')[0], /'\/auth\/reset-password'/);
  const page = readFileSync('app/auth/set-password/page.tsx', 'utf8');
  assert.match(page, /<PasswordChanged \/>/);
  assert.doesNotMatch(page, /router\.push\('\/auth\/login'\)/);
});

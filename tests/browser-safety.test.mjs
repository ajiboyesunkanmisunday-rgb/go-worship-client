import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import config from '../next.config.ts';
import { csvCell } from '../lib/csv.ts';
import { secureAddress } from '../lib/secure-address.ts';

test('text that a spreadsheet would run is kept as text', () => {
  assert.equal(csvCell('=HYPERLINK("x")'), '"\'=HYPERLINK(""x"")"');
  assert.equal(csvCell('@SUM(A1)'), '"\'@SUM(A1)"');
  assert.equal(csvCell('+1+cmd|calc'), '"\'+1+cmd|calc"');
  assert.equal(csvCell('+234 (80) 1234-5678'), '"+234 (80) 1234-5678"');
  assert.equal(csvCell('-25.50'), '"-25.50"');
  assert.equal(csvCell('Grace "Ola" Ade'), '"Grace ""Ola"" Ade"');
  assert.equal(csvCell(undefined), '""');
});

test('only secure addresses and pages of this site are opened', () => {
  const page = 'https://church.go-worship.com/checkout';
  assert.equal(secureAddress('https://pay.leadremit.online/x', page), 'https://pay.leadremit.online/x');
  assert.equal(secureAddress('/payments/status', page), 'https://church.go-worship.com/payments/status');
  assert.equal(secureAddress('javascript:alert(1)', page), null);
  assert.equal(secureAddress('data:text/html,x', page), null);
  assert.equal(secureAddress('http://pay.example.com', page), null);
  assert.equal(secureAddress('http://localhost:3000/c/1', 'http://localhost:3000/give'), 'http://localhost:3000/c/1');
});

/** Runs the QR tool's script against a minimal page and returns what it shows. */
async function qrPage(search) {
  const elements = {};
  const element = (id) => (elements[id] ??= { value: id === 'label' ? 'Give' : '', hidden: true, textContent: '', requestSubmit() { return this.onsubmit({ preventDefault() {} }); } });
  const origin = 'https://church.go-worship.com';
  const location = { origin, href: `${origin}/tools/qr/index.html${search}`, search };
  vm.runInNewContext(readFileSync('public/tools/qr/qr.js', 'utf8'), { document: { getElementById: element }, location, URL, URLSearchParams });
  await new Promise((done) => setImmediate(done));
  return elements;
}

test('the QR page does not present another site as the church checkout', async () => {
  for (const search of [
    '?checkoutUrl=https://attacker.example/pay&qrCodeUrl=https://attacker.example/qr.png',
    '?checkoutUrl=https://church.go-worship.com/c/1&qrCodeUrl=https://go-worship.com.attacker.example/qr.png',
    '?checkoutUrl=javascript:alert(1)&qrCodeUrl=https://api.go-worship.com/qr.png',
  ]) {
    const page = await qrPage(search);
    assert.equal(page.result?.hidden ?? true, true, search);
  }
  const page = await qrPage('?checkoutUrl=https://church.go-worship.com/c/1&qrCodeUrl=https://api.go-worship.com/qr.png');
  assert.equal(page.result.hidden, false);
  assert.equal(page.link.href, 'https://church.go-worship.com/c/1');
});

test('the development utility that asks for a password is not served', async () => {
  const redirects = await config.redirects();
  assert.ok(redirects.some(({ source }) => source === '/tools/captcha/:path*'));
});

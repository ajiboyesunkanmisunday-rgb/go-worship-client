import assert from 'node:assert/strict';
import { test } from 'node:test';
import { typedSubdomain, webAddressError, webAddressHost } from '../lib/web-address.ts';

const churches = [
  { name: 'Grace Chapel', domain: 'grace.go-worship.com' },
  { name: 'Hope Centre', domain: 'hopecentre.org' },
];

test('requires a value for whichever address type is chosen', () => {
  assert.equal(webAddressError('subdomain', '  '), 'Enter a subdomain for the church.');
  assert.equal(webAddressError('custom', ''), 'Enter the church’s own domain.');
});

test('accepts a well formed subdomain or domain', () => {
  assert.equal(webAddressError('subdomain', 'city-of-david', churches), null);
  assert.equal(webAddressError('subdomain', ' CityOfDavid ', churches), null);
  assert.equal(webAddressError('custom', 'worship.cityofdavid.org', churches), null);
});

test('refuses a subdomain that is not a single name', () => {
  for (const value of ['grace.chapel', '-grace', 'grace-', 'grace chapel', 'a'.repeat(64)]) {
    assert.match(webAddressError('subdomain', value), /letters, numbers and hyphens/, value);
  }
});

test('refuses names the platform answers on', () => {
  for (const value of ['www', 'admin', 'cac', 'auth', 'app', 'api']) {
    assert.match(webAddressError('subdomain', value), /used by the platform/, value);
  }
});

test('refuses a custom domain that is not a bare host name', () => {
  for (const value of ['https://cityofdavid.org', 'cityofdavid.org/home', 'cityofdavid', 'city of david.org']) {
    assert.match(webAddressError('custom', value), /domain only/, value);
  }
});

test('sends platform addresses to the subdomain option', () => {
  assert.match(webAddressError('custom', 'grace.go-worship.com'), /Hosted subdomain/);
  assert.match(webAddressError('custom', 'go-worship.com'), /Hosted subdomain/);
});

test('refuses an address another church has', () => {
  assert.equal(
    webAddressError('subdomain', 'Grace', churches),
    'grace.go-worship.com is already used by Grace Chapel.'
  );
  assert.equal(
    webAddressError('custom', 'HopeCentre.org', churches),
    'hopecentre.org is already used by Hope Centre.'
  );
});

test('gives the host a church would be reached on', () => {
  assert.equal(webAddressHost('subdomain', ' Grace '), 'grace.go-worship.com');
  assert.equal(webAddressHost('custom', 'HopeCentre.org'), 'hopecentre.org');
  assert.equal(webAddressHost('subdomain', ''), '');
});

test('keeps a hyphen while a subdomain is being typed', () => {
  let box = '';
  for (const key of 'City of-David') box = typedSubdomain(box + key);
  assert.equal(box, 'city-of-david');
});

test('refuses a subdomain left ending in a hyphen', () => {
  assert.equal(typedSubdomain('  grace '), 'grace-');
  assert.match(webAddressError('subdomain', typedSubdomain('grace ')), /ending with a hyphen/);
});

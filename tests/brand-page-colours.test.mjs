import { test } from 'node:test';
import assert from 'node:assert/strict';

const { pageColours, hardToRead } = await import('../lib/site-colours.ts');

const untouched = {
  backgroundColor: '#FFFFFF',
  surfaceColor: '#F6F8FB',
  textColor: '#1F2937',
  mutedTextColor: '#6B7280',
};

test('brand colours left at the server values change nothing', () => {
  assert.deepEqual(pageColours(undefined, untouched), {});
  assert.equal(hardToRead(untouched), false);
});

test('a changed brand colour reaches the page', () => {
  assert.deepEqual(pageColours(undefined, { ...untouched, backgroundColor: '#fff7e6' }), { background: '#fff7e6' });
});

test('a colour chosen in the template is used before the brand', () => {
  assert.deepEqual(pageColours({ background: '#000000' }, { backgroundColor: '#fff7e6', textColor: '#222222' }), {
    background: '#000000',
    heading: '#222222',
  });
});

test('values that are not hex colours are ignored', () => {
  assert.deepEqual(pageColours(undefined, { backgroundColor: 'url(x)', textColor: '#123' }), {});
});

test('dark words on a dark background are reported', () => {
  assert.equal(hardToRead({ backgroundColor: '#101010' }), true);
});

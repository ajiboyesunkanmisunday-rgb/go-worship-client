import { test } from 'node:test';
import assert from 'node:assert/strict';

const { FUND_TYPES, fundProblems, fundTypeLabel } = await import('../lib/fund.ts');

test('a fund needs a name, a code and a type before it is sent', () => {
  assert.deepEqual(Object.keys(fundProblems({ name: ' ', code: '', fundType: '' })), ['name', 'code', 'fundType']);
  assert.deepEqual(fundProblems({ name: 'General Tithe', code: 'TITHE-1', fundType: 'TITHE' }), {});
});

test('a code with spaces is refused', () => {
  assert.ok(fundProblems({ name: 'Building', code: 'NEW ROOF', fundType: 'BUILDING' }).code);
});

test('the types offered are the nine the API accepts', () => {
  assert.equal(FUND_TYPES.length, 9);
  assert.equal(fundTypeLabel('BENEVOLENCE'), 'Benevolence');
});

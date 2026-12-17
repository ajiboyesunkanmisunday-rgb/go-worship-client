import test from 'node:test';
import assert from 'node:assert/strict';
import { matchesSearch } from '../lib/list-search.ts';

test('an empty search matches everything', () => {
  assert.equal(matchesSearch('', 'Grace Chapel'), true);
  assert.equal(matchesSearch('   ', 'Grace Chapel'), true);
});

test('words may appear in any order and in any field, ignoring case', () => {
  assert.equal(matchesSearch('chapel GRACE', 'Grace Chapel', 'ACTIVE'), true);
  assert.equal(matchesSearch('active grace', 'Grace Chapel', 'ACTIVE'), true);
});

test('every word must be found', () => {
  assert.equal(matchesSearch('grace hope', 'Grace Chapel'), false);
});

test('missing fields are ignored', () => {
  assert.equal(matchesSearch('grace', undefined, null, 'Grace Chapel'), true);
  assert.equal(matchesSearch('undefined', undefined), false);
});

test('a slip of the pen still finds the word', () => {
  assert.equal(matchesSearch('sneekers', 'Sneakers'), true);
  assert.equal(matchesSearch('gracce chapel', 'Grace Chapel'), true);
  assert.equal(matchesSearch('chpael', 'Grace Chapel'), true);
  assert.equal(matchesSearch('sunnday', 'Sunday service'), true);
});

test('typing the start of a word with a slip still finds it', () => {
  assert.equal(matchesSearch('servcie', 'Sunday services'), true);
});

test('short words and unrelated words do not match by accident', () => {
  assert.equal(matchesSearch('gre', 'Grace Chapel'), false);
  assert.equal(matchesSearch('hope', 'Grace Chapel'), false);
  assert.equal(matchesSearch('zzzz', 'Grace Chapel'), false);
});

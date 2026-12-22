import assert from 'node:assert/strict';
import { test } from 'node:test';
import { passwordStrength } from '../lib/password-strength.ts';

test('an empty password has no score and no tips', () => {
  assert.deepEqual(passwordStrength(''), { score: 0, label: '', tips: [] });
});

test('a password under 8 characters is too short whatever it contains', () => {
  const result = passwordStrength('Ab1!xyz');
  assert.equal(result.score, 1);
  assert.equal(result.label, 'Too short');
  assert.ok(result.tips.includes('Use at least 8 characters'));
});

test('one character repeated is weak even when it is long', () => {
  const result = passwordStrength('aaaaaaaaaaaaaaaa');
  assert.equal(result.score, 1);
  assert.equal(result.label, 'Weak');
  assert.equal(result.tips[0], 'Avoid repeating the same characters');
});

test('the score rises with length, case, numbers and symbols', () => {
  assert.equal(passwordStrength('abcdefgh').score, 1);
  assert.equal(passwordStrength('abcdefg1').score, 1);
  assert.equal(passwordStrength('Abcdefg1').score, 2);
  assert.equal(passwordStrength('Abcdefg1!').score, 3);
  const strong = passwordStrength('Correct-Horse-9-Battery');
  assert.equal(strong.score, 4);
  assert.equal(strong.label, 'Strong');
  assert.deepEqual(strong.tips, []);
});

test('tips name only what is missing', () => {
  assert.deepEqual(passwordStrength('Abcdefghijkl9').tips, ['Add a symbol']);
  assert.deepEqual(passwordStrength('abcdefghijkl').tips, ['Mix upper and lower case letters', 'Add a number', 'Add a symbol']);
});

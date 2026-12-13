import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mostUsedPlan, planCycle, planLimits, planPrice } from '../lib/plan-view.ts';

test('writes whole prices without cents and part prices with them', () => {
  assert.equal(planPrice(29, 'USD'), '$29');
  assert.equal(planPrice(29.5, 'USD'), '$29.50');
  assert.equal(planPrice(0, 'USD'), '$0');
  assert.equal(planPrice(2490, undefined), '2,490');
  assert.equal(planPrice(undefined, 'USD'), '\u2014');
});

test('names the billing period', () => {
  assert.equal(planCycle('MONTHLY'), '/ month');
  assert.equal(planCycle('YEARLY'), '/ year');
  assert.equal(planCycle('ONE_TIME'), 'one-time');
  assert.equal(planCycle(undefined), '');
});

test('reads an empty limit as unlimited and mentions a trial only when there is one', () => {
  assert.deepEqual(planLimits({ maxUsers: null, maxCampuses: 1, trialPeriodDays: 30 }), [
    'Unlimited users',
    '1 campus',
    '30-day free trial',
  ]);
  assert.deepEqual(planLimits({ maxUsers: 10000, trialPeriodDays: 0 }), ['10,000 users', 'Unlimited campuses']);
});

test('picks the plan most subscriptions are on', () => {
  assert.equal(mostUsedPlan([{ planId: 'a' }, { planId: 'b' }, { planId: 'b' }, {}]), 'b');
  assert.equal(mostUsedPlan([]), undefined);
});

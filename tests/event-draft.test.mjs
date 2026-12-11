import assert from 'node:assert/strict';
import { test } from 'node:test';
import { NEW_EVENT, draftFromEvent, eventBody, eventDraftErrors } from '../lib/event-draft.ts';

const stored = {
  id: 'event-1',
  name: 'Harvest service',
  description: 'Bring a friend',
  location: 'Main hall',
  startAt: '2027-01-10T09:00:00.000Z',
  endAt: '2027-01-10T11:00:00.000Z',
  eventType: 'SERVICE',
  status: 'PUBLISHED',
  registrationRequired: true,
  maxCapacity: 200,
  reminderHours: 48,
  campus: { id: 'campus-1', name: 'Central' },
};

test('saving an event without changes sends every stored value back', () => {
  assert.deepEqual(eventBody(draftFromEvent(stored), stored.status), {
    name: 'Harvest service',
    description: 'Bring a friend',
    location: 'Main hall',
    startAt: stored.startAt,
    endAt: stored.endAt,
    eventType: 'SERVICE',
    campus: { id: 'campus-1' },
    registrationRequired: true,
    maxCapacity: 200,
    reminderHours: 48,
    status: 'PUBLISHED',
  });
});

test('leaving the end, campus and capacity empty means none', () => {
  const body = eventBody({ ...NEW_EVENT, name: 'Prayers', location: 'Hall', startAt: '2027-01-10T09:00' }, 'DRAFT');

  assert.equal(body.endAt, null);
  assert.equal(body.campus, null);
  assert.equal(body.maxCapacity, null);
});

test('refuses an end before the start and impossible numbers', () => {
  const errors = eventDraftErrors({
    ...NEW_EVENT,
    name: 'Prayers',
    location: 'Hall',
    startAt: '2027-01-10T09:00',
    endAt: '2027-01-10T08:00',
    maxCapacity: '0',
    reminderHours: '1000',
  });

  assert.deepEqual(Object.keys(errors).sort(), ['endAt', 'maxCapacity', 'reminderHours']);
});

test('asks for the name, start and place', () => {
  assert.deepEqual(Object.keys(eventDraftErrors(NEW_EVENT)).sort(), ['location', 'name', 'startAt']);
});

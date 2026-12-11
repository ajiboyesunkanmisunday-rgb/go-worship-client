import type { CreateEventPayload, EventRecord, EventStatus, EventType } from './api/tenant';

/** The event form's values, as the boxes hold them. */
export type EventDraft = {
  name: string;
  description: string;
  location: string;
  startAt: string;
  endAt: string;
  eventType: EventType;
  campusId: string;
  registrationRequired: boolean;
  maxCapacity: string;
  reminderHours: string;
};

export const NEW_EVENT: EventDraft = {
  name: '',
  description: '',
  location: '',
  startAt: '',
  endAt: '',
  eventType: 'SERVICE',
  campusId: '',
  registrationRequired: false,
  maxCapacity: '',
  reminderHours: '24',
};

/** An API timestamp as the value of a date and time box, in the viewer's time zone. */
function toInput(value?: string): string {
  if (!value) return '';
  const at = new Date(value);
  if (Number.isNaN(at.getTime())) return '';
  return new Date(at.getTime() - at.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

export function draftFromEvent(event: EventRecord): EventDraft {
  return {
    name: event.name ?? '',
    description: event.description ?? '',
    location: event.location ?? '',
    startAt: toInput(event.startAt),
    endAt: toInput(event.endAt),
    eventType: event.eventType ?? NEW_EVENT.eventType,
    campusId: event.campus?.id ?? '',
    registrationRequired: event.registrationRequired ?? false,
    maxCapacity: event.maxCapacity ? String(event.maxCapacity) : '',
    reminderHours: String(event.reminderHours || NEW_EVENT.reminderHours),
  };
}

const wholeNumber = (value: string, max: number) => /^\d+$/.test(value) && Number(value) >= 1 && Number(value) <= max;

/** What stops a draft being saved, by field; empty when nothing does. */
export function eventDraftErrors(draft: EventDraft): Partial<Record<keyof EventDraft, string>> {
  const errors: Partial<Record<keyof EventDraft, string>> = {};
  if (!draft.name.trim()) errors.name = 'Enter the event name';
  if (!draft.startAt) errors.startAt = 'Choose when the event starts';
  if (draft.endAt && draft.startAt && new Date(draft.endAt) <= new Date(draft.startAt)) {
    errors.endAt = 'The end must be after the start';
  }
  if (!draft.location.trim()) errors.location = 'Enter where the event takes place';
  if (draft.maxCapacity && !wholeNumber(draft.maxCapacity, 1_000_000)) {
    errors.maxCapacity = 'Enter a whole number, or leave it empty for no limit';
  }
  if (!wholeNumber(draft.reminderHours, 720)) errors.reminderHours = 'Enter a number of hours from 1 to 720';
  return errors;
}

/** The whole event as the API stores it: an update replaces every field. */
export function eventBody(draft: EventDraft, status: EventStatus): CreateEventPayload {
  return {
    name: draft.name.trim(),
    description: draft.description.trim(),
    location: draft.location.trim(),
    startAt: new Date(draft.startAt).toISOString(),
    endAt: draft.endAt ? new Date(draft.endAt).toISOString() : null,
    eventType: draft.eventType,
    campus: draft.campusId ? { id: draft.campusId } : null,
    registrationRequired: draft.registrationRequired,
    maxCapacity: draft.maxCapacity ? Number(draft.maxCapacity) : null,
    reminderHours: Number(draft.reminderHours),
    status,
  };
}

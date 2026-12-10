import type { ChurchEvent } from '@/lib/api/church';

const escapeText = (value: string) =>
  value.replaceAll('\\', '\\\\').replaceAll(';', '\\;').replaceAll(',', '\\,').replace(/\r\n|\r|\n/g, '\\n');

const stamp = (value: string) => new Date(value).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

/** iCalendar (RFC 5545) text for one event. */
export function calendarText(event: ChurchEvent): string {
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Go Worship//Church Events//EN',
    'BEGIN:VEVENT',
    `UID:${event.id}@go-worship`,
    `DTSTAMP:${stamp(new Date().toISOString())}`,
    `DTSTART:${stamp(event.startAt)}`,
    ...(event.endAt ? [`DTEND:${stamp(event.endAt)}`] : []),
    `SUMMARY:${escapeText(event.title)}`,
    `DESCRIPTION:${escapeText(event.description ?? '')}`,
    `LOCATION:${escapeText(event.location ?? '')}`,
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n');
}

export function downloadCalendar(event: ChurchEvent): void {
  const url = URL.createObjectURL(new Blob([calendarText(event)], { type: 'text/calendar;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'church-event.ics';
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

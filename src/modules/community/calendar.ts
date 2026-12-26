/** One event as an iCalendar file (RFC 5545), which every calendar app can open. */
import type { ContentOf } from './items';
import { momentOf } from './time';

const escape = (s: string) => s.replace(/[\\;,]/g, '\\$&').replace(/\r\n?|\n/g, '\\n');
const stamp = (d: Date) => d.toISOString().replace(/[-:]|\.\d{3}/g, '');

/** Lines may be 75 bytes long. Longer ones go on after a line break and a space, never inside a letter. */
function fold(line: string): string {
  const bytes = new TextEncoder();
  const out: string[] = [];
  let now = '';
  let size = 0;
  for (const letter of line) {
    const more = bytes.encode(letter).length;
    if (size + more > 74) {
      out.push(now);
      now = ' ';
      size = 1;
    }
    now += letter;
    size += more;
  }
  return [...out, now].join('\r\n');
}

export function calendarFile(id: string, e: ContentOf<'event'>, note?: string, now = new Date()): string {
  const description = [e.details, note].filter(Boolean).join('\n\n');
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//LifeLink//Community//EN',
    'BEGIN:VEVENT',
    `UID:${id}`,
    `DTSTAMP:${stamp(now)}`,
    `DTSTART:${stamp(momentOf(e.start, e.zone))}`,
    ...(e.end ? [`DTEND:${stamp(momentOf(e.end, e.zone))}`] : []),
    `SUMMARY:${escape(e.title)}`,
    ...(e.place ? [`LOCATION:${escape(e.place)}`] : []),
    ...(description ? [`DESCRIPTION:${escape(description)}`] : []),
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].map(fold).join('\r\n');
}

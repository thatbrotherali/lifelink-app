/** Clock times at a place, and the moments they stand for. */

const CLOCK = /^(2\d{3})-(\d\d)-(\d\d)T(\d\d):(\d\d)$/;

export function isClockTime(value: string): boolean {
  if (!CLOCK.test(value)) return false;
  const at = Date.parse(`${value}:00Z`);
  // Refuses 31 February, which would otherwise quietly become 3 March.
  return !Number.isNaN(at) && new Date(at).toISOString().slice(0, 16) === value;
}
export function isZone(value: string): boolean {
  if (value.length > 60 || !/^[A-Za-z][\w+/-]*$/.test(value)) return false;
  try {
    new Intl.DateTimeFormat('en', { timeZone: value });
    return true;
  } catch {
    return false;
  }
}
export const hereZone = (): string => Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';

/** How far the zone's clock is ahead of UTC at that moment, in milliseconds. */
function ahead(at: number, zone: string): number {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: zone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit',
  }).formatToParts(at);
  const n = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  return Date.UTC(n('year'), n('month') - 1, n('day'), n('hour'), n('minute'), n('second')) - Math.floor(at / 1000) * 1000;
}

export function momentOf(clock: string, zone: string): Date {
  const asUtc = Date.parse(`${clock}:00Z`);
  const first = asUtc - ahead(asUtc, zone);
  // Once more, because the clocks may change between the two.
  return new Date(asUtc - ahead(first, zone));
}
/** The clock time here for a moment, in the form that date fields use. */
export function clockAt(at: Date): string {
  const two = (n: number) => String(n).padStart(2, '0');
  return `${at.getFullYear()}-${two(at.getMonth() + 1)}-${two(at.getDate())}T${two(at.getHours())}:${two(at.getMinutes())}`;
}

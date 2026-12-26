/** What is sent, and the links that hand it to the phone's own apps. No side effects. */
import { formatDate, t } from '@/core';
import type { Position } from '@/platform';
import type { AlertRecord, Confirmation, Contact, Details, Purpose } from './types';

/* ---- Numbers ---- */

/** Digits with an optional "+", or undefined if this cannot be a phone number. */
export function cleanPhone(input: string): string | undefined {
  const text = input.trim().replace(/^00/, '+').replace(/\(0\)/, '').replace(/[\s().\-/]/g, '');
  return /^\+?\d{3,15}$/.test(text) ? text : undefined;
}
export function cleanEmergency(input: string): string | undefined {
  const text = input.replace(/[\s().-]/g, '');
  return /^\+?[\d*#]{2,15}$/.test(text) ? text : undefined;
}
export const callLink = (number: string) => `tel:${number.replaceAll('#', '%23')}`;

/** Apple and Android phones read "sms:" differently, most of all with several people or a prepared text. */
export type TextApp = 'apple' | 'other';
export const textApp = (userAgent = navigator.userAgent): TextApp => (/iPhone|iPad|iPod|Macintosh/.test(userAgent) ? 'apple' : 'other');
export function textLink(phones: string[], body: string, app: TextApp = textApp()): string {
  const text = encodeURIComponent(body);
  if (app === 'other') return `sms:${phones.join(',')}?body=${text}`;
  return phones.length > 1 ? `sms:/open?addresses=${phones.join(',')}&body=${text}` : `sms:${phones[0]}&body=${text}`;
}

/* ---- Position ---- */

/** How far off a reading may be by now: its accuracy, and a brisk walk since it was taken. */
const doubt = (p: Position, now: number) => p.accuracy + (3 * Math.max(0, now - Date.parse(p.at))) / 1000;
export const better = (a: Position | undefined, b: Position, now = Date.now()): Position => (a && doubt(a, now) <= doubt(b, now) ? a : b);

export const metres = (accuracy: number): string => {
  const m = Math.max(1, Math.ceil(accuracy));
  return m < 1000 ? t('safety.metres', { n: String(m < 20 ? m : Math.ceil(m / 10) * 10) }) : t('safety.kilometres', { n: (Math.ceil(m / 100) / 10).toFixed(1) });
};
/** For the message: whole date, minutes and offset, because the reader may be in another country. */
export const moment = (at: string | Date): string =>
  formatDate(at, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZoneName: 'shortOffset' })
    // These thin spaces would double the cost and length of a text message.
    .replace(/[\u202f\u00a0\u2009]/g, ' ');
export const clock = (at: string | Date): string => formatDate(at, { hour: '2-digit', minute: '2-digit' }).replace(/[\u202f\u00a0\u2009]/g, ' ');

/** Easy to read out: no letters or digits that look alike. */
const LETTERS = 'ACDEFGHJKMNPQRTVWXY3479';
export const newReference = (): string =>
  Array.from(crypto.getRandomValues(new Uint32Array(4)), (n) => LETTERS[n % LETTERS.length]).join('');

/* ---- The message ---- */

const oneLine = (s: string) => s.replace(/\s+/g, ' ').trim();
const identity = (c: Confirmation, name: string) =>
  c.by === 'none' ? undefined : t(`safety.message.by.${c.by}`, { name, time: clock(c.at) });

export interface MessageParts {
  details: Pick<Details, 'name' | 'phone' | 'facts'>;
  alert: Pick<AlertRecord, 'ref' | 'startedAt' | 'test' | 'quiet' | 'confirmation' | 'safe'>;
  purpose: Purpose;
  position?: Position;
  geoLink: boolean;
  memberId?: string;
  now?: Date;
}
export function buildMessage({ details, alert, purpose, position, geoLink, memberId, now = new Date() }: MessageParts): string {
  const name = oneLine(details.name);
  const { ref, test, quiet } = alert;
  const confirmation = purpose === 'safe' ? (alert.safe ?? { by: 'none' as const, at: now.toISOString() }) : alert.confirmation;
  const lines: (string | false | undefined)[] = [
    test && t('safety.message.test'),
    confirmation.by === 'none' && t('safety.message.unconfirmed', { name }),
  ];
  if (purpose === 'safe') {
    lines.push(
      t('safety.message.safe', { name, ref, time: moment(alert.startedAt) }),
      confirmation.by === 'none' && t('safety.message.safeCheck', { name }),
    );
  } else {
    lines.push(
      t(test ? 'safety.message.sosTest' : 'safety.message.sos', { name }),
      !test && t(quiet ? 'safety.message.quiet' : 'safety.message.call'),
      details.phone && t('safety.message.phone', { phone: details.phone }),
      memberId && t('safety.message.member', { id: memberId }),
      position
        ? t('safety.message.where', {
            lat: position.latitude.toFixed(5), long: position.longitude.toFixed(5), accuracy: metres(position.accuracy), time: moment(position.at),
          })
        : t('safety.message.nowhere'),
      position && geoLink && `geo:${position.latitude.toFixed(5)},${position.longitude.toFixed(5)}`,
      details.facts && t('safety.message.facts', { facts: oneLine(details.facts) }),
    );
  }
  lines.push(identity(confirmation, name), t('safety.message.sent', { time: moment(now), ref }), test && t('safety.message.testEnd'));
  return lines.filter(Boolean).join('\n');
}

export const phonesOf = (contacts: Contact[]): string[] => contacts.flatMap((c) => c.phone ?? []);

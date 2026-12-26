/** An item in ordinary words, for a message or a letter. */
import { formatDate, type Translate } from '@/core';
import type { Content, ContentOf } from './items';
import { hereZone, momentOf } from './time';

export function eventTime(t: Translate, e: ContentOf<'event'>): string {
  const show = (clock: string, options: Intl.DateTimeFormatOptions) => formatDate(momentOf(clock, e.zone), { ...options, timeZone: e.zone });
  const day: Intl.DateTimeFormatOptions = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' };
  const time: Intl.DateTimeFormatOptions = { hour: '2-digit', minute: '2-digit' };
  const start = t('community.time.at', { day: show(e.start, day), time: show(e.start, time) });
  const sameDay = e.end?.slice(0, 10) === e.start.slice(0, 10);
  const range = e.end ? t('community.time.until', { start, end: sameDay ? show(e.end, time) : t('community.time.at', { day: show(e.end, day), time: show(e.end, time) }) }) : start;
  return e.zone === hereZone() ? range : t('community.time.zone', { time: range, zone: e.zone.replaceAll('_', ' ') });
}

export function inWords(t: Translate, c: Content, from: string | undefined): string {
  const part = (key: string, value: string | undefined) => (value ? `${t(key)}: ${value}` : undefined);
  const bullets = (key: string, list: string[]) => (list.length ? [t(key), ...list.map((x) => `- ${x}`)].join('\n') : undefined);
  const body: (string | undefined)[] =
    c.kind === 'event' ? [part('community.field.start', eventTime(t, c)), part('community.field.place', c.place), c.details]
    : c.kind === 'offer' ? [part('community.field.when', c.when), part('community.field.place', c.place), c.details, part('community.field.contact', c.contact)]
    : c.kind === 'proposal' ? [c.details, bullets('community.field.pros', c.pros), bullets('community.field.cons', c.cons), bullets('community.field.questions', c.questions)]
    : [c.details, bullets('community.field.options', c.options), t('community.poll.informal')];
  const label = c.kind === 'offer' ? t(`community.offer.${c.direction}`) : t(`community.kind.${c.kind}`);
  return [`${label}: ${c.title}`, ...body, from ? t('community.words.from', { name: from }) : undefined].filter(Boolean).join('\n\n');
}

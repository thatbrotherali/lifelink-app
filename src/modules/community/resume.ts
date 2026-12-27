import { formatDate, type Resume } from '@/core';
import { items } from './items';
import { momentOf } from './time';

const WEEK = 7 * 24 * 3_600_000;
/** The events the member keeps, within a week. */
export async function resume(): Promise<Resume[]> {
  const now = Date.now();
  return (await items.list()).flatMap(({ key, value }): Resume[] => {
    if (value.content.kind !== 'event' || value.demo) return [];
    const at = momentOf(value.content.start, value.content.zone).getTime();
    if (at <= now || at >= now + WEEK) return [];
    return [{ title: value.content.title, detail: formatDate(new Date(at), { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }), to: `/community/item/${key}`, why: 'soon', at: new Date(at).toISOString() }];
  });
}

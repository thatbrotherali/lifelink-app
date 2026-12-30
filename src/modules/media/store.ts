import { getStore } from '@/core';
import { type Item } from './types';

/** Kept to come back to. Only on this device. */
export const saved = getStore<Item & { at: string }>('media', 'saved');
/** Where the member stopped, for things with more than one sitting. */
export interface Place {
  item: Item;
  part: number;
  title: string;
  seconds: number;
  at: string;
}
export const places = getStore<Place>('media', 'places');
/** "libraries": the member said that LifeLink may ask the open libraries. */
export const prefs = getStore<boolean>('media', 'prefs');
/** Seconds enjoyed this month, by maker. It decides how the member's equal share would be divided, and never leaves the device. */
export interface Use { month: string; maker: string; seconds: number }
export const used = getStore<Use>('media', 'used');
export const monthOf = (d = new Date()) => d.toISOString().slice(0, 7);
let waiting = Promise.resolve();
/** Bands let people trade these concerts as long as no money is involved, so they never count towards pay. */
export function count({ maker, kind, licence }: Item, seconds: number): void {
  if (!maker || seconds < 1 || (kind === 'music' && !licence)) return;
  const month = monthOf();
  const key = `${month}|${maker}`.slice(0, 200);
  waiting = waiting.then(async () => used.put(key, { month, maker, seconds: ((await used.get(key))?.seconds ?? 0) + seconds })).catch(() => undefined);
}

/**
 * Events, volunteering, proposals and polls. Everything here was made by the member on this device, or
 * opened by the member from a file or code. There is no shared server, so nothing arrives by itself.
 */
import { getStore } from '@/core';
import type { Draft } from '@/ui';

export const KINDS = ['event', 'offer', 'proposal', 'poll'] as const;
export type Kind = (typeof KINDS)[number];
/** Volunteering now lives in Local works, where hours can be confirmed. Offers that exist, or that arrive, still open. */
export const NEW_KINDS = ['event', 'proposal', 'poll'] as const satisfies readonly Kind[];

/** What the maker writes. This is exactly what is shared. */
export type Content =
  /** `start` and `end` are clock times at the place itself ("2027-01-30T14:00"), and `zone` says which clock. */
  | { kind: 'event'; title: string; start: string; end?: string; zone: string; place?: string; details?: string }
  | { kind: 'offer'; title: string; direction: 'offer' | 'need'; when?: string; place?: string; details?: string; contact?: string }
  | { kind: 'proposal'; title: string; details?: string; pros: string[]; cons: string[]; questions: string[] }
  | { kind: 'poll'; title: string; details?: string; options: string[] };
export type ContentOf<K extends Kind> = Extract<Content, { kind: K }>;

/** What this device knows about it. Never shared. */
export interface Item<C extends Content = Content> {
  content: C;
  addedAt: string;
  /** Present when it came from someone else. The name is whatever the file said: "" when it gave none. */
  from?: string;
  /** An example, which the member can remove in one step. */
  demo?: true;
}

export const LENGTH = { title: 120, short: 200, details: 2_000, option: 80 };
export const COUNT = { list: 10, optionsMin: 2, options: 8 };

export const items = getStore<Item>('community', 'items');

/** Answers to a poll of the member's own. No names and no times are kept. */
export interface Tally {
  /** Given on this device: how many chose each option. */
  room: number[];
  /** From answer codes: the code's own number and what it chose. A second answer replaces the first. */
  codes: Record<string, number>;
}
export const tallies = getStore<Tally>('community', 'tallies');

/** The member's answer to someone else's poll. */
export interface Answer {
  choice: number;
  /** Stays the same when the answer is changed, so that it is counted once. */
  code: string;
}
export const answers = getStore<Answer>('community', 'answers');

/** What the member was writing. By "new-<kind>", or the id of the item. */
export type FormValues = Record<'title' | 'start' | 'end' | 'place' | 'details' | 'when' | 'contact' | 'pros' | 'cons' | 'questions' | 'options', string> & { direction: 'offer' | 'need' };
export const drafts = getStore<Draft<FormValues>>('community', 'drafts');

export async function addOwn(content: Content): Promise<string> {
  const id = crypto.randomUUID();
  await items.put(id, { content, addedAt: new Date().toISOString() });
  return id;
}
export async function removeItem(id: string): Promise<void> {
  await items.delete(id);
  await tallies.delete(id);
  await answers.delete(id);
  await drafts.delete(id);
}
export const isOwn = (item: Item): boolean => item.from === undefined;

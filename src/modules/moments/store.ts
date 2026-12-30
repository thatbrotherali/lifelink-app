/** Small news between people who know each other. Everything is kept on this device; nothing is sent by itself. */
import { getStore } from '@/core';

export const KINDS = ['news', 'need', 'offer', 'found'] as const;
export type Kind = (typeof KINDS)[number];
export const LENGTH = { text: 500, name: 60, title: 160, alt: 200, list: 40 };

/** Something found in LifeLink (`to`) or on the web (`link`). */
export interface Found { title: string; by?: string; to?: string; link?: string }
/** Exactly what is shared. Who else gets it is never in it. */
export interface Copy {
  id: string;
  from: string;
  at: string;
  kind: Kind;
  text: string;
  photo?: { data: string; alt: string };
  found?: Found;
}
export interface Moment {
  copy: Copy;
  own: boolean;
  /** For the member's own memory: names of lists and people it was meant for. */
  audience?: string[];
  shared?: true;
  sorted?: true;
  noMemory?: true;
  demo?: true;
}
export interface Reply { id: string; moment: string; from: string; at: string; text: string }
export interface PeopleList { name: string; people: string[] }

export const moments = getStore<Moment>('moments', 'moments');
export const replies = getStore<Reply>('moments', 'replies');
export const lists = getStore<PeopleList>('moments', 'lists');

export async function removeMoment(id: string): Promise<void> {
  await moments.delete(id);
  for (const r of await replies.list()) if (r.value.moment === id) await replies.delete(r.key);
}
export async function addExamples(t: (key: string) => string): Promise<void> {
  const ago = (hours: number) => new Date(Date.now() - hours * 3_600_000).toISOString();
  for (const [n, kind, hours] of [['1', 'news', 3], ['2', 'need', 20], ['3', 'found', 45]] as const)
    await moments.put(`demo-${n}`, { own: false, demo: true, copy: { id: `demo-${n}`, from: t(`moments.demo.${n}.name`), at: ago(hours), kind, text: t(`moments.demo.${n}`), ...(kind === 'found' && { found: { title: t('moments.demo.3.found'), to: '/media/audiobook/archive/manfromsnowyriver_0906_librivox' } }) } });
}
export async function removeExamples(): Promise<void> {
  for (const { key, value } of await moments.list()) if (value.demo) await removeMoment(key);
}

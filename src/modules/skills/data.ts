import { addDays, getStore, isoDay, type Held } from '@/core';
import source from './content/qualifications.json';
import testsJson from './content/tests.json';

export interface Qualification { id: string; name: string; kind: 'test' | 'official'; plain: string; issuer: string; years: number | null; how: string; links: { name: string; url: string }[]; note?: string }
export interface Question { q: string; must: number; options: { text: string; right: boolean }[]; why: string }
export interface Test { source: string; know: string[]; questions: Question[] }
export const list = source.qualifications as Qualification[];
export const place = source.place;
export const byId = (id: string | undefined) => list.find((q) => q.id === id);
export const testOf = (id: string): Test | undefined => (testsJson as Record<string, Test>)[id];

/** One line for each certificate. Never a number from a card, never a mark, never a test that was not passed. */
export const held = getStore<Held>('skills', 'held');
export const RIGHT = 7;

/** Passed: at least 7 of 8, and every question that is about someone's life or safety. */
export const passes = (test: Test, right: boolean[]): boolean =>
  right.length === test.questions.length && right.filter(Boolean).length >= RIGHT && test.questions.every((q, i) => !q.must || right[i]);

export const lastDay = (q: Qualification, from = isoDay()): string | undefined => {
  if (!q.years) return undefined;
  const [y, m, d] = from.split('-').map(Number);
  return addDays(isoDay(new Date(y! + q.years, m! - 1, d!)), -1);
};
export const keep = (q: Qualification, proof: Held['proof'], until = lastDay(q)) => held.put(q.id, { id: q.id, proof, at: isoDay(), ...(until && { until }) });
export type State = 'none' | 'told' | 'ended' | 'soon' | 'current';
/** "soon": ends within 60 days, so there is time to renew. */
export const stateOf = (h: Held | undefined, today = isoDay()): State =>
  !h ? 'none' : h.until && h.until < today ? 'ended' : h.proof === 'told' ? 'told' : h.until && h.until <= addDays(today, 60) ? 'soon' : 'current';

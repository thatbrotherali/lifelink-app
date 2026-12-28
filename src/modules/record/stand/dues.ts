import { getStore, type Where } from '@/core';
import { dayKey } from '../store';
import AU from './lists/AU.json';
import US from './lists/US.json';

/**
 * Standing is who someone is here, and never changes with how life goes. Situation is how life goes, in the member's own
 * words, and decides only what comes first. What follows from both is what they may be due: from whom, by when, and
 * whether it came. LifeLink never decides that anyone is entitled: the office does, and the words say "may".
 */
export const WHO = ['citizen', 'refugee', 'resident', 'other'] as const;
export type Who = (typeof WHO)[number];
/** Each question with its answers, the hardest first: those who need most should not have to read furthest. */
export const SITUATION = {
  home: ['none', 'risk', 'ok'], food: ['low', 'ok'], money: ['none', 'low', 'ok'], health: ['need', 'ok'], papers: ['missing', 'ok'], work: ['want', 'cannot', 'ok'],
} as const;
export type Part = keyof typeof SITUATION;
export const PARTS = Object.keys(SITUATION) as Part[];
export const AGES = ['young', 'mid', 'old'] as const;
/** The card is an Australian one, so it is asked about only there. */
export const factsFor = (country?: string) => FACTS.filter((f) => f !== 'card' || country !== 'US');
export const FACTS = ['child', 'rent', 'loans', 'bills', 'card', 'dismissed'] as const;
/** Things that happened on a day, from which a limit runs. */
export const DAYS = ['left', 'ended', 'arrived'] as const;
export type DayFact = (typeof DAYS)[number];

export interface Stand {
  who?: Who; age?: (typeof AGES)[number];
  parts: Partial<Record<Part, string>>;
  has: string[]; days: Partial<Record<DayFact, string>>;
  at: string;
}
export interface Due {
  id: string; area: string; rank: number; title: string; about: string; owner: string; url: string; phone?: string; region?: string;
  who: string[]; when: string[][]; papers: string[]; wait?: string; late?: string;
  limit?: { from: string; days: number; text: string }; answer?: { days: number; text: string };
  /** Asking for another look at a no: until when, and the page that says how. */
  review?: { days: number; url: string };
}
interface DueList { country: string; checked: string; /** Where missing papers are put right. */ identity: string; dues: Due[] }
export type DueState = 'asked' | 'came' | 'no' | 'notMine';
/** How far a request is, as the office told the member. */
export const STAGES = ['sent', 'checking', 'needs'] as const;
export interface Kept {
  state: DueState; day: string;
  /** What the office gave or said: its number for the case, who the member spoke to, and when it will answer. */
  ref?: string; person?: string; by?: string; note?: string; stage?: (typeof STAGES)[number];
  /** Something that is not on our list, in the member's own words. Its key starts with "own-". */
  title?: string; owner?: string;
}
export const OWN = 'own-';
export const ownDue = (id: string, k: Kept | undefined): Due | undefined =>
  k?.title && id.startsWith(OWN) ? { id, area: 'own', rank: 9, title: k.title, about: '', owner: k.owner ?? '', url: '', who: [], when: [], papers: [] } : undefined;

export const stand = getStore<Stand>('record', 'stand');
export const kept = getStore<Kept>('record', 'dues');
/** Written in scripts/dues, and copied here by build.mjs. */
export const LISTS = [AU, US] as DueList[];
export const listFor = (country: string | undefined): DueList | undefined => LISTS.find((l) => l.country === country);
export const DUES = LISTS.flatMap((l) => l.dues);
export const EMPTY: Stand = { parts: {}, has: [], days: {}, at: '' };

const says = (s: Stand, word: string): boolean => {
  const [kind, value] = word.split(':') as [string, string?];
  if (kind === 'any') return true;
  if (kind === 'age') return s.age === value;
  if (kind === 'has') return s.has.includes(value!);
  if (kind === 'no') return !s.has.includes(value!);
  if (kind === 'day') return !!s.days[value as DayFact];
  const answer = s.parts[kind as Part];
  // Having no money at all is also having too little.
  return answer === value || (word === 'money:low' && answer === 'none');
};
/** Someone who did not say who they are is shown what is open to everyone, and nothing that could turn out not to be. */
export const mayBeDue = (s: Stand, where: Where | undefined): Due[] =>
  (listFor(where?.country)?.dues ?? [])
    .filter((d) => (!d.region || d.region === where?.region) && d.who.includes(s.who ?? 'other') && d.when.some((all) => all.every((w) => says(s, w))))
    .sort((a, b) => a.rank - b.rank);

export const addDays = (day: string, n: number): string => { const d = new Date(`${day}T12:00:00`); d.setDate(d.getDate() + n); return dayKey(d); };
/** The last day, when the member told us the day it runs from. */
export const lastDay = (d: Due, s: Stand): string | undefined => {
  const from = d.limit && s.days[d.limit.from as DayFact];
  return from && addDays(from, d.limit!.days);
};
/** No office says so: two weeks is when LifeLink suggests asking again. */
export const ASK_AGAIN = 14;
export const answerBy = (d: Due, k: Kept): string => k.by || addDays(k.day, d.answer?.days ?? ASK_AGAIN);
export const reviewBy = (d: Due, k: Kept): string | undefined => (d.review && addDays(k.day, d.review.days));

export interface Sorted { open: Due[]; asked: Due[]; came: Due[]; no: Due[]; apart: Due[] }
/** Open ones with a day that is near come first, then what matters most. What was asked for stays, even if the situation has changed. */
export function sorted(s: Stand, where: Where | undefined, marks: Record<string, Kept | undefined>, today = dayKey()): Sorted {
  const now = mayBeDue(s, where);
  const all = [...DUES, ...Object.entries(marks).flatMap(([id, k]) => ownDue(id, k) ?? [])];
  const by = (state: DueState) => all.filter((d) => marks[d.id]?.state === state);
  const near = (d: Due) => { const last = lastDay(d, s); return last && last >= today ? last : '9999'; };
  return {
    open: now.filter((d) => !marks[d.id]).sort((a, b) => (a.rank === 0 ? 0 : 1) - (b.rank === 0 ? 0 : 1) || near(a).localeCompare(near(b)) || a.rank - b.rank),
    asked: by('asked').sort((a, b) => answerBy(a, marks[a.id]!).localeCompare(answerBy(b, marks[b.id]!))),
    came: by('came'), no: by('no'), apart: now.filter((d) => marks[d.id]?.state === 'notMine'),
  };
}

export type Focus = 'tonight' | 'hold' | 'build' | 'steady';
/** What comes first. Never shown as a grade: it is only the order of things. */
export function focusOf(s: Stand): Focus | undefined {
  const p = s.parts;
  if (Object.keys(p).length === 0) return undefined;
  if (p.home === 'none' || (p.food === 'low' && p.money === 'none')) return 'tonight';
  if (p.home === 'risk' || p.food === 'low' || p.money === 'none' || p.money === 'low' || p.health === 'need' || p.papers === 'missing') return 'hold';
  return p.work === 'want' ? 'build' : 'steady';
}
/** The parts that led to the focus, so that the member sees why. */
export const reasons = (s: Stand): Part[] => PARTS.filter((p) => s.parts[p] && s.parts[p] !== 'ok' && s.parts[p] !== 'cannot');
/** Where help is for each part when no list exists for the country, or nothing on it fits. */
export const PART_HELP: Record<Part, string> = {
  home: '/services/topic/housing', food: '/services/topic/food', money: '/services/topic/money', health: '/services/topic/health', papers: '/services/topic/documents', work: '/services/topic/work',
};

import { getStore, type RecordArea, type RecordFact } from '@/core';
import type { Draft } from '@/ui';

export const ENTRY_KINDS = ['job', 'study', 'certificate', 'skill', 'language'] as const;
export type EntryKind = (typeof ENTRY_KINDS)[number];
/** Something the member writes about themselves. */
export interface Entry { kind: EntryKind; title: string; org?: string; from?: string; to?: string; details?: string }
export interface Step { text: string; done?: true }
export interface Goal { area: RecordArea; title: string; by?: string; steps: Step[]; madeAt: string; doneAt?: string }
export interface About { headline?: string; about?: string; contact?: string }

/** Five questions for each part of life, and where help is when the answer is no. */
export const QUESTIONS: Record<RecordArea, readonly { id: string; help: string }[]> = {
  health: [
    { id: 'doctor', help: '/services/topic/health' }, { id: 'food', help: '/services/topic/food' }, { id: 'sleep', help: '/wellbeing/evening' },
    { id: 'move', help: '/wellbeing' }, { id: 'talk', help: '/services/topic/health' },
  ],
  learning: [
    { id: 'read', help: '/learn/start' }, { id: 'numbers', help: '/learn/start' }, { id: 'digital', help: '/learn/course/digital-basics' },
    { id: 'scams', help: '/learn/course/digital-basics' }, { id: 'learning', help: '/learn' },
  ],
  safety: [
    { id: 'home', help: '/services/topic/safety' }, { id: 'roof', help: '/services/topic/housing' }, { id: 'number', help: '/services' },
    { id: 'people', help: '/safety/setup' }, { id: 'papers', help: '/services/topic/documents' },
  ],
  work: [
    { id: 'money', help: '/services/topic/money' }, { id: 'rights', help: '/services/topic/work' }, { id: 'cv', help: '/record/cv' },
    { id: 'useful', help: '/works' }, { id: 'next', help: '/record/area/work' },
  ],
};
export const REPLIES = ['yes', 'partly', 'no'] as const;
export type Reply = (typeof REPLIES)[number];
export interface Check { area: RecordArea; at: string; replies: Record<string, Reply> }

export const entries = getStore<Entry>('record', 'entries');
export const goals = getStore<Goal>('record', 'goals');
/** By "<area>/<day>": one for each day, so that a second look on the same day replaces the first. */
export const checks = getStore<Check>('record', 'checks');
export const about = getStore<About>('record', 'about');
/** What the member was writing for the CV. By "new", or the key of the entry. */
export type EntryValues = Record<'title' | 'org' | 'from' | 'to' | 'details', string> & { kind: EntryKind };
export const drafts = getStore<Draft<EntryValues>>('record', 'drafts');

/** Not a mark: how many things are in place, out of those answered. */
export const inPlace = (c: Check) => ({ yes: Object.values(c.replies).filter((r) => r === 'yes').length, of: Object.keys(c.replies).length });
/** The latest look, and the one before it to compare with. */
export function latest(all: Check[], area: RecordArea): { now?: Check; before?: Check } {
  const mine = all.filter((c) => c.area === area).sort((a, b) => b.at.localeCompare(a.at));
  return { now: mine[0], before: mine[1] };
}
/** The first thing that is missing decides the next step: "no" before "partly". */
export function nextFrom(c: Check | undefined): { id: string; help: string } | undefined {
  if (!c) return undefined;
  const list = QUESTIONS[c.area];
  return list.find((q) => c.replies[q.id] === 'no') ?? list.find((q) => c.replies[q.id] === 'partly');
}
export const goalStep = (g: Goal) => g.steps.find((s) => !s.done);

/** How things are, in words. Compared with nothing and nobody. */
export function standing(c: Check): 'all' | 'most' | 'some' | 'none' {
  const { yes, of } = inPlace(c);
  return yes === of ? 'all' : yes === 0 ? 'none' : yes * 2 >= of ? 'most' : 'some';
}
export type Next = { title: string; to: string; goal?: true } | { help: string; to: string };
/** One next step: the member's own goal first, then what the look showed, then what another part of LifeLink suggests. */
export function nextIn(area: RecordArea, all: Check[], list: Goal[], facts: RecordFact[]): Next | undefined {
  const goal = list.find((g) => g.area === area && !g.doneAt);
  if (goal) return { title: goalStep(goal)?.text ?? goal.title, to: `/record/area/${area}`, goal: true };
  const missing = nextFrom(latest(all, area).now);
  if (missing) return { help: missing.id, to: missing.help };
  const fact = facts.find((f) => f.area === area && f.kind === 'next');
  return fact && { title: fact.title, to: fact.to ?? `/record/area/${area}` };
}
/** What was achieved, newest first. */
export const doneIn = (area: RecordArea, list: Goal[], facts: RecordFact[]): RecordFact[] =>
  [...facts.filter((f) => f.area === area && f.kind === 'done'), ...list.filter((g) => g.area === area && g.doneAt).map((g): RecordFact => ({ area, kind: 'done', title: g.title, at: g.doneAt }))]
    .sort((a, b) => (b.at ?? '').localeCompare(a.at ?? ''));
export const dayKey = (d = new Date()): string => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

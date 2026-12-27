import { getStore, type RecordArea } from '@/core';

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

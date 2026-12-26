/** What is kept about finding a starting point: one record, on this device only. Deleting it leaves nothing. */
import { getStore } from '@/core';
import { MAX_SESSIONS, estimate, placementOf, sureOfAll, type Placement } from './engine';
import { SUBJECTS, type Band, type Goal, type Learner, type Question, type Subject } from './types';

/** An answer keeps its subject and band, so that it still counts if the question is changed or removed later. */
export interface Answer {
  id: string;
  subject: Subject;
  band: Band;
  session: number;
  /** Position in the question's own list of options, or -1 for "I don't know this yet". */
  choice: number;
  right: boolean;
  /** Plain facts about how it was answered. */
  seconds: number;
  changed: number;
  listened: boolean;
}
export interface StartState {
  version: 1;
  /** Makes the order of questions and options the member's own, and the same after a reload. */
  seed: string;
  learner: Learner;
  goal: Goal;
  /** The first is session 1. One without `finishedAt` is still going on. */
  sessions: { startedAt: string; finishedAt?: string }[];
  answers: Answer[];
  /** Where the member chose something easier or harder. It wins over the estimate. */
  chosen: Partial<Record<Subject, Band>>;
}

const KEY = 'mine';
export const start = getStore<StartState>('learn', 'start');

let waiting: Promise<unknown> = Promise.resolve();
/** Changes wait for each other. Nothing is written if the record was deleted in the meantime. */
export function change(how: (s: StartState) => StartState): Promise<void> {
  const run = async () => {
    const now = await start.get(KEY);
    if (now) await start.put(KEY, how(now));
  };
  const next = waiting.then(run, run);
  waiting = next.catch(() => undefined);
  return next;
}

const now = () => new Date().toISOString();

/** Does nothing when there is a record already, for example from another open tab. */
export async function begin(learner: Learner, goal: Goal): Promise<void> {
  if (await start.get(KEY)) return;
  await start.put(KEY, { version: 1, seed: crypto.randomUUID(), learner, goal, sessions: [{ startedAt: now() }], answers: [], chosen: {} });
}

export const nextSession = () => change((s) => (unfinished(s) || complete(s) ? s : { ...s, sessions: [...s.sessions, { startedAt: now() }] }));

export const finishSession = () =>
  change((s) => ({ ...s, sessions: s.sessions.map((x) => (x.finishedAt ? x : { ...x, finishedAt: now() })) }));

/** Time with a question open is counted up to this many seconds: after that the member was probably away. */
const AWAY = 180;

export const answer = (q: Question, choice: number, seconds: number, listened: boolean) =>
  change((s) => {
    const old = s.answers.find((a) => a.id === q.id);
    const mine: Answer = {
      id: q.id,
      subject: q.subject,
      band: q.band,
      session: old?.session ?? s.sessions.length,
      choice,
      right: q.options[choice]?.right ?? false,
      seconds: Math.min(AWAY, (old?.seconds ?? 0) + Math.round(seconds)),
      changed: (old?.changed ?? 0) + (old && old.choice !== choice ? 1 : 0),
      listened: listened || (old?.listened ?? false),
    };
    return { ...s, answers: old ? s.answers.map((a) => (a === old ? mine : a)) : [...s.answers, mine] };
  });

export const choose = (subject: Subject, band: Band | undefined) =>
  change((s) => {
    const { [subject]: _old, ...chosen } = s.chosen;
    return { ...s, chosen: band ? { ...chosen, [subject]: band } : chosen };
  });

export const forget = async (): Promise<void> => {
  await waiting;
  await start.clear();
};

/* ---- Reading it ---- */

export const unfinished = (s: StartState): boolean => !s.sessions.at(-1)?.finishedAt;
export const inSession = (s: StartState, session = s.sessions.length): Answer[] => s.answers.filter((a) => a.session === session);
/** Nothing more to ask: every subject is sure enough, or the last session is over. */
export const complete = (s: StartState): boolean =>
  !unfinished(s) && (s.sessions.length >= MAX_SESSIONS || sureOfAll(estimate(s.answers)));

export interface StartingPoint extends Placement {
  subject: Subject;
  /** The band in use: the member's choice, or else the estimate in `band`. */
  use: Band;
  chosen: boolean;
}
/** Only subjects with an answer, what the member wants to do first at the top. Empty until a session is finished. */
export function startingPoints(s: StartState): StartingPoint[] {
  const last = s.sessions.filter((x) => x.finishedAt).length;
  const answers = s.answers.filter((a) => a.session <= last);
  const e = estimate(answers);
  return SUBJECTS.filter((x) => answers.some((a) => a.subject === x))
    .sort((a, b) => Number(b === s.goal) - Number(a === s.goal))
    .map((subject) => {
      const p = placementOf(e, subject);
      return { ...p, subject, use: s.chosen[subject] ?? p.band, chosen: s.chosen[subject] !== undefined };
    });
}

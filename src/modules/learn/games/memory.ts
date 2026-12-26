/** The Memory Game: study a set, then say which one is missing or which one is new. Rules only, no screen and no clock. */
import { shuffled, type Random } from './random';
import type { Ending, Rules, Run, Timed } from './types';

export const SHAPES = ['circle', 'triangle', 'square', 'diamond', 'star', 'cross', 'hexagon', 'heart'] as const;
export type Shape = (typeof SHAPES)[number];
export type Item = string;
export const isShape = (item: Item): item is Shape => (SHAPES as readonly string[]).includes(item);

/** Look-alikes are left out: no I, O or Q, no 0 or 1. */
const LETTERS = [...'ABCDEFGHJKLMNPRSTUVWXYZ'];
const NUMBERS = [...'23456789'];

/** Levels 1 to 4 use letters, 5 to 8 add numbers, 9 and up add shapes. */
export const poolFor = (level: number): Item[] =>
  level <= 4 ? LETTERS : level <= 8 ? [...LETTERS, ...NUMBERS] : [...LETTERS, ...NUMBERS, ...SHAPES];
/** Three to begin with, one more every two levels, never more than twelve. */
export const sizeFor = (level: number) => Math.min(3 + Math.floor((level - 1) / 2), 12);
export const studyMs = (size: number) => 900 + size * 650;

export const ROUNDS: Record<'daily' | 'practice' | 'endless', number> = { daily: 10, practice: Infinity, endless: Infinity };
export const LIVES = 3;
const GAP_MS = 700;
const FEEDBACK_MS = 1100;
const LAST_FEEDBACK_MS = 900;

export interface Round {
  set: Item[];
  /** true: which is missing? false: which is new? */
  missing: boolean;
  /** Missing: what is still there, in a new order. */
  rest: Item[];
  options: Item[];
  answer: Item;
}

const pick = (random: Random, from: readonly Item[], n: number, not: readonly Item[] = []) =>
  shuffled(from.filter((x) => !not.includes(x)), random).slice(0, n);

/** Draws random numbers in the same order as the owner's game. */
export function dealRound(random: Random, level: number): Round {
  const pool = poolFor(level);
  const set = pick(random, pool, sizeFor(level));
  if (random() < 0.5) {
    const answer = set[Math.floor(random() * set.length)]!;
    const rest = pick(random, set.filter((x) => x !== answer), set.length - 1);
    return { set, missing: true, rest, answer, options: pick(random, [answer, ...pick(random, pool, 3, set)], 4) };
  }
  const answer = pick(random, pool, 1, set)[0]!;
  return { set, missing: false, rest: [], answer, options: pick(random, [...set, answer], set.length + 1) };
}

export interface MemoryState extends Timed {
  phase: 'study' | 'gap' | 'ask' | 'answered' | 'paused' | 'over';
  mode: keyof typeof ROUNDS;
  relaxed: boolean;
  random: Random;
  level: number;
  /** Endless only. */
  lives?: number;
  round: Round;
  shownAt: number;
  said?: Item;
  marks: boolean[];
  correct: number;
  reactionMs: number;
  ending?: Ending;
}

export function beginMemory(mode: MemoryState['mode'], relaxed: boolean, random: Random): MemoryState {
  return study({
    phase: 'study', mode, relaxed, random, level: 1, lives: mode === 'endless' ? LIVES : undefined,
    round: dealRound(random, 1), shownAt: 0, marks: [], correct: 0, reactionMs: 0,
    due: null, answering: false, showing: false, interrupted: false,
  });
}

const study = (s: MemoryState): MemoryState => ({ ...s, phase: 'study', said: undefined, due: null, answering: false, showing: !s.relaxed });
const ask = (s: MemoryState): MemoryState => ({ ...s, phase: 'ask', due: null, answering: s.relaxed, showing: !s.relaxed });

/** Relaxed: "I am ready" after studying, "Next" after an answer. */
export function continueMemory(s: MemoryState): MemoryState {
  if (!s.relaxed) return s;
  return s.phase === 'study' ? ask(s) : s.phase === 'answered' ? next(s) : s;
}

function next(s: MemoryState): MemoryState {
  if (s.lives === 0) return { ...s, phase: 'over', due: null, ending: 'chances' };
  if (s.marks.length >= ROUNDS[s.mode]) return { ...s, phase: 'over', due: null, ending: 'finished' };
  // The Daily climbs every round, so that everyone sees the same sets. Otherwise a right answer climbs.
  const level = s.mode === 'daily' ? s.marks.length + 1 : 1 + s.correct;
  return study({ ...s, level, round: dealRound(s.random, level) });
}

export function answerMemory(s: MemoryState, said: Item, at: number): MemoryState {
  if (s.phase !== 'ask' || s.showing || (!s.relaxed && at < s.shownAt)) return s;
  const right = said === s.round.answer;
  const lives = s.lives === undefined ? undefined : s.lives - (right ? 0 : 1);
  return {
    ...s, phase: 'answered', said, lives, answering: false,
    marks: [...s.marks, right], correct: s.correct + (right ? 1 : 0),
    reactionMs: s.reactionMs + (s.relaxed ? 0 : at - s.shownAt),
    due: s.relaxed ? null : at + (lives === 0 ? LAST_FEEDBACK_MS : FEEDBACK_MS),
  };
}

export const memoryRules: Rules<MemoryState> = {
  tick(s, at) {
    if (s.phase === 'study') return { ...s, phase: 'gap', due: at + GAP_MS };
    if (s.phase === 'gap') return ask(s);
    if (s.phase === 'answered') return next(s);
    return s;
  },
  shown(s, at) {
    if (!s.showing) return s;
    const seen = { ...s, showing: false, shownAt: at };
    return s.phase === 'study' ? { ...seen, due: at + studyMs(s.round.set.length) } : { ...seen, answering: true };
  },
  pause: (s) => ({ ...s, phase: 'paused', due: null, showing: false, answering: false, interrupted: true }),
  // An answered round is over. Any other is studied again from the start.
  resume: (s) => (s.said === undefined ? study(s) : next(s)),
};

export function memoryRun(s: MemoryState): Pick<Run, 'questions' | 'correct' | 'marks' | 'averageMs' | 'interrupted'> {
  const questions = s.marks.length;
  return { interrupted: s.interrupted || undefined, questions, correct: s.correct, marks: s.marks, averageMs: s.relaxed || !questions ? undefined : s.reactionMs / questions };
}

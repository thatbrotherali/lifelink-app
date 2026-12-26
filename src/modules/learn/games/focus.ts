/** The Focus Game: press for a plus, hold back when it is circled. Rules only, no screen and no clock. */
import type { Random } from './random';
import type { Ending, Rules, Run, Timed } from './types';

export const SIGNS: Record<'daily' | 'practice' | 'endless', number> = { daily: 30, practice: Infinity, endless: Infinity };
export const CHANCES = 3;
const CIRCLED = 0.25;
const WAIT_MIN = 700;
const WAIT_MAX = 2300;
export const WINDOW_START = 1000;
export const WINDOW_MIN = 450;
const FEEDBACK_MS = 450;
const LAST_FEEDBACK_MS = 700;
const RELAXED_FEEDBACK_MS = 700;

export type Outcome = 'hit' | 'hold' | 'slow' | 'circle' | 'soon' | 'held';
const isRight = (o: Outcome) => o === 'hit' || o === 'hold';

export interface Sign {
  waitMs: number;
  circled: boolean;
}
export function dealSign(random: Random): Sign {
  const waitMs = WAIT_MIN + random() * (WAIT_MAX - WAIT_MIN);
  return { waitMs, circled: random() < CIRCLED };
}

export interface FocusState extends Timed {
  phase: 'wait' | 'sign' | 'feedback' | 'paused' | 'over';
  mode: keyof typeof SIGNS;
  relaxed: boolean;
  random: Random;
  sign: Sign;
  shownAt: number;
  windowMs: number;
  /** Why the last sign counted as it did. Stays until the next result. */
  last?: Outcome;
  marks: boolean[];
  hits: number;
  slips: { circle: number; slow: number; soon: number };
  reactionMs: number;
  ending?: Ending;
}

export function beginFocus(mode: FocusState['mode'], relaxed: boolean, random: Random, at: number): FocusState {
  return wait({
    phase: 'wait', mode, relaxed, random, sign: { waitMs: 0, circled: false }, shownAt: 0, windowMs: WINDOW_START,
    marks: [], hits: 0, slips: { circle: 0, slow: 0, soon: 0 }, reactionMs: 0,
    due: null, answering: false, showing: false, interrupted: false,
  }, at);
}

const mistakes = (s: FocusState) => s.slips.circle + s.slips.slow + s.slips.soon;
const outOfChances = (s: FocusState) => s.mode === 'endless' && mistakes(s) >= CHANCES;
export const chancesLeft = (s: FocusState) => (s.mode === 'endless' ? CHANCES - mistakes(s) : undefined);

function wait(s: FocusState, at: number): FocusState {
  if (outOfChances(s)) return { ...s, phase: 'over', due: null, answering: false, ending: 'chances' };
  if (s.marks.length >= SIGNS[s.mode]) return { ...s, phase: 'over', due: null, answering: false, ending: 'finished' };
  const sign = dealSign(s.random);
  if (s.relaxed) return { ...s, phase: 'sign', sign, due: null, answering: true };
  return { ...s, phase: 'wait', sign, due: at + sign.waitMs, answering: false, showing: false };
}

function settle(s: FocusState, last: Outcome, at: number, tookMs = 0): FocusState {
  const slip = last === 'circle' ? 'circle' : last === 'soon' ? 'soon' : 'slow';
  const next: FocusState = {
    ...s, phase: 'feedback', last, answering: false, showing: false,
    marks: [...s.marks, isRight(last)],
    hits: s.hits + (last === 'hit' ? 1 : 0),
    slips: isRight(last) ? s.slips : { ...s.slips, [slip]: s.slips[slip] + 1 },
    reactionMs: s.reactionMs + tookMs,
  };
  // Endless: after every ten hits there is a little less time, down to a floor.
  if (s.mode === 'endless' && last === 'hit' && next.hits % 10 === 0) next.windowMs = Math.max(WINDOW_MIN, s.windowMs - 50);
  next.due = at + (s.relaxed ? RELAXED_FEEDBACK_MS : outOfChances(next) ? LAST_FEEDBACK_MS : FEEDBACK_MS);
  return next;
}

/** `at` is when the finger or key went down, not when the page heard about it. */
export function pressFocus(s: FocusState, at: number): FocusState {
  if (s.phase === 'wait') return settle(s, 'soon', at);
  if (s.phase !== 'sign') return s;
  if (s.relaxed) return settle(s, s.sign.circled ? 'circle' : 'hit', at);
  if (s.showing || at < s.shownAt) return settle(s, 'soon', at);
  if (s.due !== null && at > s.due) return focusRules.tick(s, at);
  return s.sign.circled ? settle(s, 'circle', at) : settle(s, 'hit', at, at - s.shownAt);
}

/** Relaxed only: saying "hold back" instead of staying still. */
export function holdFocus(s: FocusState, at: number): FocusState {
  return s.relaxed && s.phase === 'sign' ? settle(s, s.sign.circled ? 'hold' : 'held', at) : s;
}

export const focusRules: Rules<FocusState> = {
  tick(s, at) {
    if (s.phase === 'wait') return { ...s, phase: 'sign', due: null, showing: true };
    if (s.phase === 'sign') return settle(s, s.sign.circled ? 'hold' : 'slow', at);
    if (s.phase === 'feedback') return wait(s, at);
    return s;
  },
  shown: (s, at) => (s.showing ? { ...s, showing: false, answering: true, shownAt: at, due: at + s.windowMs } : s),
  pause: (s) => ({ ...s, phase: 'paused', due: null, showing: false, answering: false, interrupted: true }),
  // A new sign, so that one glimpsed before the break is not known in advance.
  resume: (s, at) => wait(s, at),
};

export function focusRun(s: FocusState): Pick<Run, 'questions' | 'correct' | 'marks' | 'averageMs' | 'slips' | 'interrupted'> {
  return {
    interrupted: s.interrupted || undefined,
    questions: s.marks.length, correct: s.marks.filter(Boolean).length, marks: s.marks, slips: s.slips,
    averageMs: s.relaxed || !s.hits ? undefined : s.reactionMs / s.hits,
  };
}

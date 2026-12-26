/** The Decision Game: a picture, "is" or "is not", and a word. Is the sentence true? Rules only, no screen and no clock. */
import { shuffled, type Random } from './random';
import type { Ending, Mode, Rules, Run, Timed } from './types';

/** The order matters: the Daily puzzle is drawn from it. */
export const WORDS = [
  'ball', 'umbrella', 'pig', 'butterfly', 'airplane', 'car', 'mouse', 'hat', 'house', 'cow',
  'bus', 'tree', 'flower', 'bee', 'cup', 'ballerina', 'bird', 'chair', 'book', 'cherry',
] as const;
export type Word = (typeof WORDS)[number];

export const QUESTIONS: Record<Mode, number> = { daily: 10, practice: Infinity, short: 10, long: 20, endless: Infinity };

/** Endless: a second for each answer, a tenth less after every 50 right, never under 0.3 s. */
export const limitAfter = (correct: number) => Math.max(300, 1000 - 100 * Math.floor(correct / 50));

/** Pictures never change more than three times a second, however quick the answers. The wait is not timed. */
export const MIN_GAP_MS = 340;
const FIRST_COUNT_MS = 500;
const COUNT_MS = 1000;

export interface Question {
  picture: Word;
  word: Word;
  not: boolean;
  /** Whether the sentence is true. */
  truth: boolean;
}

/** Deals questions the way the owner's game does, drawing random numbers in the same order. */
export function dealer(random: Random, questions: number): () => Question {
  const order = Number.isFinite(questions) ? shuffled(WORDS.map((_, i) => i), random).slice(0, questions) : undefined;
  const any = () => Math.floor(random() * WORDS.length);
  let n = 0;
  let lastWord = -1;
  let lastPicture = -1;
  let lastNot: boolean | undefined;
  let same = 0;
  return () => {
    let word: number;
    if (order) word = order[n++]!;
    else do word = any(); while (word === lastWord);
    // About one in three shows the matching picture, so that both "is" and "is not" are worth reading.
    let picture: number;
    if (random() < 1 / 3 && word !== lastPicture) picture = word;
    else do picture = any(); while (picture === lastPicture || picture === word);
    let not = random() < 0.5;
    if (not === lastNot && same >= 2) not = !not; // Never more than two of a kind in a row.
    same = not === lastNot ? same + 1 : 1;
    lastNot = not;
    lastWord = word;
    lastPicture = picture;
    return { picture: WORDS[picture]!, word: WORDS[word]!, not, truth: not ? word !== picture : word === picture };
  };
}

export interface Answered {
  question: Question;
  /** Missing when time ran out. */
  said?: boolean;
  right: boolean;
}

export interface DecisionState extends Timed {
  phase: 'ready' | 'question' | 'answered' | 'paused' | 'over';
  mode: Mode;
  relaxed: boolean;
  deal: () => Question;
  /** Countdown: undefined is "Get ready", then 3, 2, 1. */
  count?: number;
  question: Question;
  shownAt: number;
  limitMs?: number;
  correct: number;
  marks: boolean[];
  reactionMs: number;
  last?: Answered;
  ending?: Ending;
}

export function beginDecision(mode: Mode, relaxed: boolean, random: Random, at: number): DecisionState {
  const deal = dealer(random, QUESTIONS[mode]);
  const base = {
    mode, relaxed, deal, question: deal(), shownAt: 0, correct: 0, marks: [], reactionMs: 0,
    limitMs: mode === 'endless' && !relaxed ? limitAfter(0) : undefined, interrupted: false,
  };
  return relaxed
    ? { ...base, phase: 'question', due: null, answering: true, showing: false }
    : { ...base, phase: 'ready', due: at + FIRST_COUNT_MS, answering: false, showing: false };
}

const ask = (s: DecisionState, question: Question): DecisionState => ({
  ...s, phase: 'question', count: undefined, question, due: null, answering: s.relaxed, showing: !s.relaxed,
});

function settle(s: DecisionState, said: boolean | undefined, tookMs: number, at: number): DecisionState {
  const right = said === s.question.truth;
  const marks = [...s.marks, right];
  const correct = s.correct + (right ? 1 : 0);
  const next: DecisionState = {
    ...s, phase: 'answered', due: null, answering: false, showing: false, marks, correct,
    reactionMs: s.reactionMs + tookMs, last: { question: s.question, said, right },
  };
  if (s.mode === 'endless' && !right) return { ...next, phase: 'over', ending: said === undefined ? 'time' : 'mistake' };
  if (marks.length >= QUESTIONS[s.mode] && !s.relaxed) return { ...next, phase: 'over', ending: 'finished' };
  if (s.limitMs) next.limitMs = limitAfter(correct);
  if (s.relaxed) return next;
  return at - s.shownAt >= MIN_GAP_MS ? ask(next, s.deal()) : { ...next, due: s.shownAt + MIN_GAP_MS };
}

/** `at` is when the finger or key went down. An answer from before the question was visible does not count. */
export function answerDecision(s: DecisionState, said: boolean, at: number): DecisionState {
  if (s.phase !== 'question' || s.showing) return s;
  if (s.relaxed) return settle(s, said, 0, at);
  if (at < s.shownAt) return s;
  if (s.due !== null && at > s.due) return decisionRules.tick(s, at);
  return settle(s, said, at - s.shownAt, at);
}

/** Relaxed: on to the next question when the member is ready. */
export function nextDecision(s: DecisionState): DecisionState {
  if (s.phase !== 'answered' || !s.relaxed) return s;
  if (s.marks.length >= QUESTIONS[s.mode]) return { ...s, phase: 'over', ending: 'finished' };
  return ask(s, s.deal());
}

export const decisionRules: Rules<DecisionState> = {
  tick(s, at) {
    if (s.phase === 'ready') {
      const count = s.count === undefined ? 3 : s.count - 1;
      return count === 0 ? ask(s, s.question) : { ...s, count, due: at + COUNT_MS };
    }
    if (s.phase === 'question') return settle(s, undefined, s.limitMs ?? 0, at);
    if (s.phase === 'answered') return ask(s, s.deal());
    return s;
  },
  shown: (s, at) => (s.showing ? { ...s, showing: false, answering: true, shownAt: at, due: s.limitMs ? at + s.limitMs : null } : s),
  pause: (s) => ({ ...s, phase: 'paused', due: null, showing: false, answering: false, interrupted: true }),
  // The question that was hidden is asked again from the start, after a new countdown.
  resume: (s, at) => ({
    ...s, phase: 'ready', count: undefined, due: at + FIRST_COUNT_MS,
    question: s.last && s.last.question === s.question ? s.deal() : s.question,
  }),
};

export function decisionRun(s: DecisionState): Pick<Run, 'questions' | 'correct' | 'marks' | 'averageMs' | 'interrupted'> {
  const questions = s.marks.length;
  return { interrupted: s.interrupted || undefined, questions, correct: s.correct, marks: s.marks, averageMs: s.relaxed || !questions ? undefined : s.reactionMs / questions };
}

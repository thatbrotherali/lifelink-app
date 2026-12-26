/**
 * How the questions are chosen and what the answers say. Pure: no storage, no React, no clock.
 *
 * What someone can do in the five subjects is one normal distribution with five dimensions. The subjects are correlated,
 * so an answer in maths also says a little about science, and that is what saves questions.
 *
 * HONESTY: how hard each question is (its band), how sharply it separates people (SLOPE) and how the subjects go together
 * (CORRELATION) are judgements, not measurements. They stay so until real answers have been collected with permission.
 * The simulation in simulate.ts shows what the method can do if they are about right, and how it copes when they are not.
 */
import { BANDS, SUBJECTS, type Band, type Subject } from './types';

/** How sharply knowing drops from one band to the next. */
export const SLOPE = 1.5;
/** How far apart people are before the first answer, in bands. */
export const SPREAD = 1.6;
/** How much one subject says about another, from 0 to 1. */
export const CORRELATION = 0.4;
export const SESSION_LENGTH = 7;
export const MAX_SESSIONS = 3;
/** The first question is one that most people can answer. */
export const FIRST_BAND: Band = 2;
/**
 * A subject is sure enough when its uncertainty, in bands, is this small. Tuned with simulate.ts: a stricter 0.8 used two
 * more questions for a gain of about one estimate in a hundred.
 */
export const SURE = 0.95;
/** Above this it is only a first guess. */
export const FAIR = 1.15;
/** A session stops when the best question left would remove less than this share of all uncertainty. */
export const MIN_GAIN = 0.02;

/** What the engine needs to know about an answer. "I don't know this yet" is `right: false`. */
export interface Evidence {
  subject: Subject;
  band: Band;
  right: boolean;
  /** 1 divided by the number of options. */
  guess?: number;
}
export interface Candidate {
  id: string;
  subject: Subject;
  band: Band;
}
export interface Estimate {
  mean: number[];
  cov: number[][];
}

const GUESS = 0.25;
const indexOf = (s: Subject) => SUBJECTS.indexOf(s);

export const difficulty = (band: Band): number => band - 3.5;
const knows = (theta: number, b: number) => 1 / (1 + Math.exp(-SLOPE * (theta - b)));

export function before(): Estimate {
  return {
    mean: SUBJECTS.map(() => 0),
    cov: SUBJECTS.map((_, i) => SUBJECTS.map((_s, j) => SPREAD ** 2 * (i === j ? 1 : CORRELATION))),
  };
}

/** Points and weights that stand in for a normal curve, from -4 to 4. */
const POINTS = Array.from({ length: 33 }, (_, i) => -4 + i / 4);
const total = POINTS.reduce((sum, z) => sum + Math.exp((-z * z) / 2), 0);
const WEIGHTS = POINTS.map((z) => Math.exp((-z * z) / 2) / total);

/** For one subject: the chance of a right answer, and the mean and variance after a right or a wrong one. */
function outcomes(mean: number, variance: number, b: number, guess: number) {
  const sd = Math.sqrt(variance);
  let p = 0, r1 = 0, r2 = 0, w1 = 0, w2 = 0;
  for (let i = 0; i < POINTS.length; i++) {
    const theta = mean + sd * POINTS[i]!;
    const right = WEIGHTS[i]! * (guess + (1 - guess) * knows(theta, b));
    const wrong = WEIGHTS[i]! - right;
    p += right;
    r1 += right * theta;
    r2 += right * theta * theta;
    w1 += wrong * theta;
    w2 += wrong * theta * theta;
  }
  const q = 1 - p;
  return {
    p,
    right: { mean: r1 / p, variance: r2 / p - (r1 / p) ** 2 },
    wrong: { mean: w1 / q, variance: w2 / q - (w1 / q) ** 2 },
  };
}

/**
 * What is believed after one more answer. The answered subject is worked out on its own curve, and the others move with it
 * as far as they are correlated.
 *
 * A wrong answer and "I don't know" say the same about someone: a guess that failed and no guess both mean "not known".
 * What "I don't know" prevents is a lucky right answer.
 */
export function learn(e: Estimate, { subject, band, right, guess = GUESS }: Evidence): Estimate {
  const s = indexOf(subject);
  const v = e.cov[s]![s]!;
  const after = outcomes(e.mean[s]!, v, difficulty(band), guess)[right ? 'right' : 'wrong'];
  const share = e.cov.map((row) => row[s]! / v);
  return {
    mean: e.mean.map((m, i) => m + share[i]! * (after.mean - e.mean[s]!)),
    cov: e.cov.map((row, i) => row.map((c, j) => c + share[i]! * share[j]! * (after.variance - v))),
  };
}

export const estimate = (answers: readonly Evidence[]): Estimate => answers.reduce(learn, before());

const uncertainty = (e: Estimate) => e.cov.reduce((sum, row, i) => sum + row[i]!, 0);

/** How much of all uncertainty a question is expected to remove, from 0 to 1. */
export function gain(e: Estimate, subject: Subject, band: Band): number {
  const s = indexOf(subject);
  const v = e.cov[s]![s]!;
  const { p, right, wrong } = outcomes(e.mean[s]!, v, difficulty(band), GUESS);
  const less = v - p * right.variance - (1 - p) * wrong.variance;
  const reach = e.cov.reduce((sum, row) => sum + (row[s]! / v) ** 2, 0);
  return (less * reach) / uncertainty(e);
}

export interface Placement {
  band: Band;
  /** Uncertainty in bands: about two times in three the truth is within this distance. */
  spread: number;
  sure: 'first' | 'fair' | 'good';
}
export const nearestBand = (theta: number): Band => Math.min(BANDS.length, Math.max(1, Math.round(theta + 3.5))) as Band;

export function placementOf(e: Estimate, subject: Subject): Placement {
  const i = indexOf(subject);
  const spread = Math.sqrt(e.cov[i]![i]!);
  return { band: nearestBand(e.mean[i]!), spread, sure: spread <= SURE ? 'good' : spread <= FAIR ? 'fair' : 'first' };
}

export const sureOfAll = (e: Estimate): boolean => SUBJECTS.every((s) => placementOf(e, s).spread <= SURE);

/**
 * The next question, or undefined when the session should stop. `answers` are all answers so far, in order, and
 * `inSession` is how many of them belong to this session. Among equal questions the first in `pool` is taken, so shuffle it
 * once for each member.
 */
export function nextQuestion<Q extends Candidate>(
  pool: readonly Q[],
  answers: readonly (Evidence & { id: string })[],
  inSession: number,
  first?: Subject,
): Q | undefined {
  if (inSession >= SESSION_LENGTH) return undefined;
  const used = new Set(answers.map((a) => a.id));
  let open = pool.filter((q) => !used.has(q.id));
  if (answers.length === 0) return opening(open, first);

  const e = estimate(answers);
  if (sureOfAll(e)) return undefined;
  const [a, b] = answers.slice(-2);
  // No third question in a row from one subject, even when the others have nothing left.
  if (a && a.subject === b?.subject) open = open.filter((q) => q.subject !== a.subject);
  // Every subject is met in the first session.
  const met = new Set(answers.map((x) => x.subject));
  const unmet = open.filter((q) => !met.has(q.subject));
  const missing = new Set(unmet.map((q) => q.subject)).size;
  const mustMeet = missing > 0 && SESSION_LENGTH - inSession <= missing;
  if (mustMeet) open = unmet;

  const known = new Map<string, number>();
  let best: Q | undefined;
  let most = 0;
  for (const q of open) {
    const key = `${q.subject}-${q.band}`;
    let g = known.get(key);
    if (g === undefined) known.set(key, (g = gain(e, q.subject, q.band)));
    if (g > most + 1e-12) {
      most = g;
      best = q;
    }
  }
  return mustMeet || most >= MIN_GAIN ? best : undefined;
}

function opening<Q extends Candidate>(open: Q[], first: Subject | undefined): Q | undefined {
  const wanted = open.filter((q) => q.subject === first);
  const from = wanted.length > 0 ? wanted : open;
  const far = (q: Q) => Math.abs(q.band - FIRST_BAND);
  return from.reduce<Q | undefined>((best, q) => (best && far(best) <= far(q) ? best : q), undefined);
}

export const stepBand = (band: Band, by: 1 | -1): Band => BANDS.find((b) => b === band + by) ?? band;

/**
 * Made-up learners with known levels, to judge the method before any real person has used it. Used by simulate.test.ts and
 * by hand: `LEARNERS=5000 npx vitest run src/modules/learn/start/simulate.test.ts`. Not part of the app.
 */
import { seeded, type Random } from '../games/random';
import {
  difficulty, estimate, MAX_SESSIONS, nearestBand, nextQuestion, placementOf, SESSION_LENGTH, sureOfAll,
  type Candidate, type Evidence,
} from './engine';
import { SUBJECTS, type Band, type Subject } from './types';

export interface Person {
  /** Real level in each subject, on the engine's scale. */
  level: number[];
  /** How often they say "I don't know" instead of guessing. */
  honest: number;
  /** How often a blind guess is right. */
  luck: number;
  /** How often they get something wrong that they know. */
  slip: number;
  /** How sharply questions separate this person's known from unknown. The engine assumes 1.5. */
  slope: number;
  /** How far, in bands, the writers misjudged questions. */
  misjudged: number;
}
export const GROUPS = ['typical', 'lopsided', 'spiky', 'beginners', 'advanced', 'guessers', 'lucky', 'blind', 'careless', 'roughQuestions'] as const;
export type Group = (typeof GROUPS)[number];

/**
 * How the made-up learners differ, in bands, and how far their subjects go together. Kept apart from the engine's own
 * assumptions, so that tuning the engine cannot quietly change the people it is judged on.
 */
const PEOPLE = { spread: 1.6, correlation: 0.5 };

const normal = (r: Random) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());

export function person(group: Group, r: Random): Person {
  const common = normal(r);
  let level = SUBJECTS.map(() => PEOPLE.spread * (Math.sqrt(PEOPLE.correlation) * common + Math.sqrt(1 - PEOPLE.correlation) * normal(r)));
  // Strong in maths and weak in language, or the other way round, by about three bands.
  if (group === 'lopsided') {
    const way = r() < 0.5 ? 1.5 : -1.5;
    level = level.map((x, i) => (i === 0 ? -way : i === 1 ? way : x * 0.6) + 0.3 * normal(r));
  }
  // Nothing in one subject says anything about another.
  if (group === 'spiky') level = SUBJECTS.map(() => -3 + 6 * r());
  if (group === 'beginners') level = SUBJECTS.map(() => -2.5 + 0.5 * normal(r));
  if (group === 'advanced') level = SUBJECTS.map(() => 2.5 + 0.5 * normal(r));
  const p: Person = { level, honest: 0.5, luck: 0.25, slip: 0.03, slope: 1.5, misjudged: 0.3 };
  if (group === 'guessers') p.honest = 0;
  if (group === 'lucky') Object.assign(p, { honest: 0, luck: 0.45 });
  // Knows none of it and still picks an answer every time.
  if (group === 'blind') Object.assign(p, { level: SUBJECTS.map(() => -6), honest: 0 });
  if (group === 'careless') p.slip = 0.12;
  if (group === 'roughQuestions') Object.assign(p, { slope: 1, misjudged: 0.6 });
  return p;
}

/** The real questions, but only their subject and band: nothing is known yet about how people answer them. */
const files = import.meta.glob<Candidate[]>('./questions/*.json', { eager: true, import: 'default' });
const pool: Candidate[] = Object.values(files).flat().map(({ id, subject, band }) => ({ id, subject, band }));
/** Bands by which a question is really harder (or, below zero, easier) than its writer thought. */
export type Shift = (q: Candidate) => number;

/** One true difficulty for each question and simulated run, so a misjudged question is misjudged for everybody. */
export const questionErrors = (r: Random): Map<string, number> => new Map(pool.map((q) => [q.id, normal(r)]));

function answer(p: Person, q: Candidate, errors: Map<string, number>, r: Random, shift: Shift): Evidence & { id: string } {
  const b = difficulty(q.band) + p.misjudged * errors.get(q.id)! + shift(q);
  const known = r() < 1 / (1 + Math.exp(-p.slope * (p.level[SUBJECTS.indexOf(q.subject)]! - b)));
  const right = known ? r() >= p.slip : r() >= p.honest && r() < p.luck;
  return { ...q, right };
}

type Answers = (Evidence & { id: string })[];
export function adaptive(p: Person, errors: Map<string, number>, r: Random, sessions = MAX_SESSIONS, shift: Shift = () => 0): Answers {
  const answers: Answers = [];
  for (let s = 0; s < sessions && !(answers.length > 0 && sureOfAll(estimate(answers))); s++) {
    for (let n = 0; n < SESSION_LENGTH; n++) {
      const q = nextQuestion(pool, answers, n);
      if (!q) break;
      answers.push(answer(p, q, errors, r, shift));
    }
  }
  return answers;
}

/** The same questions for everybody, spread evenly over the subjects and from easy to hard. */
export function fixedForm(length: number): Candidate[] {
  const form: Candidate[] = [];
  SUBJECTS.forEach((subject, i) => {
    const count = Math.floor(length / SUBJECTS.length) + (i < length % SUBJECTS.length ? 1 : 0);
    const seen: Partial<Record<Band, number>> = {};
    for (let k = 0; k < count; k++) {
      const band = Math.min(6, Math.floor(((k + 0.5) / count) * 6) + 1) as Band;
      seen[band] = (seen[band] ?? 0) + 1;
      form.push({ id: `${subject}-${band}-${seen[band]}`, subject, band });
    }
  });
  return form;
}
/** How a paper test is usually marked: the share that was right, spread evenly over the six bands. */
const marked = (answers: Answers, subject: Subject): Band => {
  const mine = answers.filter((a) => a.subject === subject);
  if (mine.length === 0) return 3;
  const share = Math.max(0, (mine.filter((a) => a.right).length / mine.length - 0.125) / 0.875);
  return Math.min(6, Math.floor(share * 6) + 1) as Band;
};

export interface Score {
  exact: number;
  near: number;
  /** How far estimates are too high (or, below zero, too low) on average, in bands. */
  off: number;
}
export interface Report {
  questions: number;
  method: Score;
  /** Equal length, the same questions for everybody, marked by counting. */
  fixed: Score;
  /** Equal length, the same questions for everybody, but read with this engine. */
  fixedModel: Score;
  subjects: Record<Subject, Score>;
  /** For each way of saying how sure: how many estimates, and how good they were. */
  sure: Record<'first' | 'fair' | 'good', Score & { count: number }>;
}

export function simulate(group: Group, learners: number, sessions = MAX_SESSIONS, seed = 'lifelink', shift: Shift = () => 0): Report {
  const r = seeded(`${seed}-${group}`);
  const tally = () => ({ exact: 0, near: 0, off: 0, count: 0 });
  const add = (t: ReturnType<typeof tally>, got: Band, real: Band) => {
    t.count++;
    t.off += got - real;
    if (got === real) t.exact++;
    if (Math.abs(got - real) <= 1) t.near++;
  };
  const method = tally(), fixed = tally(), fixedModel = tally();
  const sure = { first: tally(), fair: tally(), good: tally() };
  const subjects = Object.fromEntries(SUBJECTS.map((s) => [s, tally()])) as Record<Subject, ReturnType<typeof tally>>;
  let questions = 0;
  let errors = questionErrors(r);
  const people = Array.from({ length: learners }, (_, i) => {
    if (i % 100 === 0) errors = questionErrors(r);
    const who = person(group, r);
    const answers = adaptive(who, errors, r, sessions, shift);
    questions += answers.length;
    const e = estimate(answers);
    SUBJECTS.forEach((s, k) => {
      const got = placementOf(e, s);
      const real = nearestBand(who.level[k]!);
      add(method, got.band, real);
      add(subjects[s], got.band, real);
      add(sure[got.sure], got.band, real);
    });
    return { who, errors };
  });
  const form = fixedForm(Math.round(questions / learners));
  for (const { who, errors: err } of people) {
    const answers = form.map((q) => answer(who, q, err, r, shift));
    const e = estimate(answers);
    SUBJECTS.forEach((s, k) => {
      const real = nearestBand(who.level[k]!);
      add(fixed, marked(answers, s), real);
      add(fixedModel, placementOf(e, s).band, real);
    });
  }
  const score = (t: ReturnType<typeof tally>) => ({ exact: t.exact / t.count, near: t.near / t.count, off: t.off / t.count, count: t.count });
  return {
    questions: questions / learners,
    method: score(method),
    fixed: score(fixed),
    fixedModel: score(fixedModel),
    subjects: Object.fromEntries(SUBJECTS.map((s) => [s, score(subjects[s])])) as unknown as Record<Subject, Score>,
    sure: { first: score(sure.first), fair: score(sure.fair), good: score(sure.good) },
  };
}

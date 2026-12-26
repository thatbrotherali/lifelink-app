import { beforeEach, describe, expect, it } from 'vitest';
import { useModuleInTests } from '@/test';
import { listCatalogue } from '../adapters';
import learn from '../index';
import { lessonsFor, loadPaths, loadQuestions, optionOrder, poolFor, refOf, usable } from './content';
import { before, estimate, gain, learn as after, nextQuestion, placementOf, SESSION_LENGTH, sureOfAll, stepBand, type Candidate } from './engine';
import { spoken } from './parts/spoken';
import { answer, begin, choose, complete, finishSession, forget, nextSession, start, startingPoints, unfinished } from './state';
import { BANDS, LEARNERS, SUBJECTS, type Band, type Question, type Subject } from './types';

useModuleInTests(learn);

const pool: Candidate[] = SUBJECTS.flatMap((subject) => BANDS.flatMap((band) => [1, 2, 3, 4, 5].map((n) => ({ id: `${subject}-${band}-${n}`, subject, band }))));
const said = (id: string, right: boolean) => {
  const [subject, band] = id.split('-') as [Subject, string];
  return { id, subject, band: Number(band) as Band, right };
};
const session = (from: Candidate[], right: (q: Candidate) => boolean, answers: ReturnType<typeof said>[] = [], first?: Subject) => {
  const asked = [...answers];
  for (let n = 0; ; n++) {
    const q = nextQuestion(from, asked, n, first);
    if (!q) return asked;
    asked.push({ ...said(q.id, right(q)) });
  }
};

describe('engine', () => {
  it('moves the answered subject most and related ones a little', () => {
    const e = after(before(), said('maths-4-1', true));
    const [language, maths, science] = e.mean as [number, number, number];
    expect(maths).toBeGreaterThan(0.4);
    expect(science).toBeGreaterThan(0.1);
    expect(science).toBeCloseTo(language);
    expect(science).toBeLessThan(maths);
    expect(e.cov[1]![1]!).toBeLessThan(before().cov[1]![1]!);
    // An easy question failed says more than a hard one failed.
    expect(after(before(), said('maths-1-1', false)).mean[1]!).toBeLessThan(after(before(), said('maths-6-1', false)).mean[1]!);
  });

  it('counts a right answer for less when it may be a guess', () => {
    const q = { subject: 'maths', band: 5, right: true } as const;
    expect(after(before(), { ...q, guess: 0 }).mean[1]!).toBeGreaterThan(after(before(), q).mean[1]!);
  });

  it('starts easy with what the member wants, meets every subject, and never asks three in a row or the same twice', () => {
    for (const right of [() => true, () => false, (q: Candidate) => q.subject === 'maths']) {
      let all: ReturnType<typeof said>[] = [];
      for (let s = 0; s < 3; s++) all = session(pool, right, all, 'digital');
      expect(all[0]).toMatchObject({ subject: 'digital', band: 2 });
      expect(new Set(all.slice(0, SESSION_LENGTH).map((a) => a.subject)).size).toBe(5);
      expect(new Set(all.map((a) => a.id)).size).toBe(all.length);
      expect(all.length).toBeLessThanOrEqual(21);
      all.forEach((a, i) => expect(i >= 2 && a.subject === all[i - 1]!.subject && a.subject === all[i - 2]!.subject).toBe(false));
    }
  });

  it('tells strong maths from weak language', () => {
    let all: ReturnType<typeof said>[] = [];
    for (let s = 0; s < 3; s++) all = session(pool, (q) => (q.subject === 'maths' ? q.band <= 5 : q.subject === 'language' ? q.band <= 1 : q.band <= 3), all);
    const e = estimate(all);
    expect(placementOf(e, 'maths').band).toBeGreaterThanOrEqual(5);
    expect(placementOf(e, 'language').band).toBeLessThanOrEqual(2);
  });

  it('stops when every subject is sure enough', () => {
    const many = SUBJECTS.flatMap((s) => [2, 3, 3, 4, 4, 5].map((b, i) => said(`${s}-${b}-${i}`, b <= 3)));
    expect(sureOfAll(estimate(many))).toBe(true);
    expect(nextQuestion(pool, many, 0)).toBeUndefined();
  });

  it('copes with missing subjects, bands and questions', () => {
    expect(nextQuestion([], [], 0, 'maths')).toBeUndefined();
    const few = pool.filter((q) => q.subject === 'science' && q.band === 6);
    expect(session(few, () => true, [], 'maths')).toHaveLength(2);
    const two = pool.filter((q) => (q.subject === 'science' && q.band > 4) || (q.subject === 'maths' && q.band === 1));
    // Hard questions tell little about somebody who does not know easy ones, so this may stop early.
    expect(session(two, () => false).length).toBeGreaterThanOrEqual(2);
    expect(gain(before(), 'maths', 3)).toBeGreaterThan(gain(before(), 'maths', 6));
  });

  it('keeps steps inside the bands', () => {
    expect([stepBand(1, -1), stepBand(1, 1), stepBand(6, 1)]).toEqual([1, 2, 6]);
  });
});

describe('questions and lessons', () => {
  it('has every subject and band, each question complete', async () => {
    const all = await loadQuestions();
    expect(new Set(all.map((q) => q.id)).size).toBe(all.length);
    for (const s of SUBJECTS) for (const b of BANDS) expect(all.some((q) => q.subject === s && q.band === b), `${s} ${b}`).toBe(true);
    for (const q of all) {
      expect(q.id.startsWith(`${q.subject}-${q.band}-`), q.id).toBe(true);
      expect(q.options.length, q.id).toBe(4);
      expect(new Set(q.options.map((o) => o.text)).size, q.id).toBe(4);
      expect((q.passage ?? '').split(/\s+/).length, q.id).toBeLessThanOrEqual(90);
    }
  });

  it('leaves out broken questions', async () => {
    const good = (await loadQuestions())[0]!;
    expect(usable(good)).toBe(true);
    for (const bad of [null, {}, { ...good, options: [] }, { ...good, band: 9 }, { ...good, subject: 'art' }, { ...good, options: good.options.map((o) => ({ ...o, right: true })) }]) expect(usable(bad)).toBe(false);
  });

  it('mixes the options the same way each time in one attempt', async () => {
    const q = (await loadQuestions())[0]!;
    expect(optionOrder(q, 'a')).toEqual(optionOrder(q, 'a'));
    expect([...optionOrder(q, 'a')].sort()).toEqual([0, 1, 2, 3]);
    expect(new Set(['a', 'b', 'c', 'd', 'e', 'f'].map((s) => optionOrder(q, s).join())).size).toBeGreaterThan(1);
    expect(poolFor([q], 'a')).toEqual([q]);
  });

  it('finds lessons, or the nearest ones, and skips what has gone', async () => {
    const items = await listCatalogue();
    const paths = { maths: { '1': { adult: ['gone', 'ol-everyday-maths-1'], young: [] }, '3': { adult: ['course:digital-basics'] }, '4': { adult: ['gone'] } } };
    const titles = (b: Band, who: 'adult' | 'young' = 'adult') => lessonsFor(paths, items, 'maths', b, who).map((i) => i.ref);
    expect(titles(1)).toEqual(['link:ol-everyday-maths-1']);
    expect(titles(2)).toEqual(['link:ol-everyday-maths-1']);
    expect(titles(4)).toEqual(['carried:digital-basics']);
    expect(titles(1, 'young')).toEqual([]);
    expect(lessonsFor({}, items, 'science', 2, 'adult')).toEqual([]);
    expect(refOf('course:x')).toBe('carried:x');
  });

  it('has a path file that names real lessons', async () => {
    const refs = new Set((await listCatalogue()).map((i) => i.ref));
    const paths = await loadPaths();
    for (const s of SUBJECTS) for (const b of BANDS) for (const l of LEARNERS)
      for (const id of paths[s]?.[`${b}`]?.[l] ?? []) expect(refs.has(refOf(id)), `${s} ${b} ${l}: ${id}`).toBe(true);
  });
});

describe('what is kept', () => {
  beforeEach(forget);
  const now = async () => (await start.list())[0]!.value;
  let questions: Question[];
  const right = (q: Question) => q.options.findIndex((o) => o.right);

  it('goes through sessions, changes an answer, and lets the member choose', async () => {
    questions = await loadQuestions();
    await begin('adult', 'maths');
    await begin('young', 'science'); // A second tab changes nothing.
    expect(await now()).toMatchObject({ learner: 'adult', goal: 'maths' });
    expect(startingPoints(await now())).toEqual([]);
    const maths = questions.filter((q) => q.subject === 'maths');
    const [a, b] = maths as [Question, Question];
    await Promise.all([answer(a, -1, 4.4, false), answer(b, right(b), 1000, true)]);
    await answer(a, right(a), 2, false);
    await answer(a, right(a), 0, false);
    expect((await now()).answers).toMatchObject([
      { id: a.id, session: 1, right: true, changed: 1, seconds: 6, listened: false },
      { id: b.id, right: true, changed: 0, seconds: 180, listened: true },
    ]);
    expect(startingPoints(await now())).toEqual([]);
    await finishSession();
    const [point] = startingPoints(await now());
    expect(point).toMatchObject({ subject: 'maths', chosen: false, use: point!.band });
    await choose('maths', 6);
    expect(startingPoints(await now())[0]).toMatchObject({ use: 6, chosen: true, band: point!.band });
    await choose('maths', undefined);
    expect(startingPoints(await now())[0]!.chosen).toBe(false);

    await nextSession();
    await nextSession(); // A second tap does not begin a third.
    expect((await now()).sessions).toHaveLength(2);
    // Answers of a session that is still going on are not used yet.
    await answer(questions.find((q) => q.subject === 'science')!, -1, 1, false);
    expect(startingPoints(await now()).map((p) => p.subject)).toEqual(['maths']);
    await finishSession();
    await nextSession();
    await finishSession();
    expect(complete(await now())).toBe(true);
    await nextSession();
    expect(unfinished(await now())).toBe(false);
  });

  it('leaves nothing after deleting, also when an answer arrives late', async () => {
    questions = await loadQuestions();
    await begin('adult', 'unsure');
    await forget();
    await answer(questions[0]!, 0, 1, false);
    expect(await start.count()).toBe(0);
  });
});

describe('reading aloud', () => {
  it.each([
    ['x² + 2x − 15', 'x squared plus 2 x minus 15'],
    ['Which is equal to (x + 3)(x − 5)?', 'Which is equal to open bracket x plus 3 close bracket times open bracket x minus 5 close bracket?'],
    ['For y = x³ − 6x², where is it zero?', 'For y equals x cubed minus 6 x squared, where is it zero?'],
    ['What is log(a²b)?', 'What is log of(a squared b)?'],
    ['Why does the log float?', 'Why does the log float?'],
    ['log a = 2', 'log of a equals 2'],
    ['sin θ = 0.6, and θ is between 90° and 180°.', 'sine theta equals 0.6, and theta is between 90 degrees and 180 degrees.'],
    ['−0.8', 'minus 0.8'],
    ['A 1,000 kg car speeds up at 2 m/s². The engine drives it with 3,000 N.', 'A 1,000 kilograms car speeds up at 2 metres per second squared. The engine drives it with 3,000 newtons.'],
    ['9.8 m/s² upwards', '9.8 metres per second squared upwards'],
    ['=A3*$B$1', 'equals A 3 times dollar B dollar 1'],
    ['The delete key (⌫)', 'The delete key, marked with a cross in an arrow'],
    ['The shop ___ open now.', 'The shop blank open now.'],
    ['3/4 of them', '3 over 4 of them'],
    ['15%', '15 percent'],
    ['?', 'question mark'],
    ['A well-known man (from Peru) paid 5 more.', 'A well-known man (from Peru) paid 5 more.'],
  ])('says %s', (sign, words) => expect(spoken(sign)).toBe(words));

  it('leaves no sign in any question that a voice would skip', async () => {
    for (const q of await loadQuestions())
      for (const text of [q.passage ?? '', q.prompt, ...q.options.map((o) => o.text), ...(q.figure?.kind === 'table' ? [...q.figure.head, ...q.figure.rows.flat()] : [])])
        expect(spoken(text), q.id).not.toMatch(/[²³θ−⌫×÷=+*$%°_/]/);
  });
});

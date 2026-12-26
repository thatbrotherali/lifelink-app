import { describe, expect, it } from 'vitest';
import { useModuleInTests } from '@/test';
import learn from '../index';
import golden from './daily.golden.json';
import { answerDecision, beginDecision, dealer, decisionRules, decisionRun, limitAfter, MIN_GAP_MS, nextDecision, WORDS, type DecisionState } from './decision';
import { beginFocus, chancesLeft, dealSign, focusRules, focusRun, holdFocus, pressFocus, type FocusState } from './focus';
import { answerMemory, beginMemory, continueMemory, dealRound, memoryRules, memoryRun, poolFor, sizeFor, studyMs, type MemoryState } from './memory';
import { dailyRandom, dayOf, puzzleNumber, seeded } from './random';
import { bestOf, finishRun, judge, loadPrefs, runs, savePrefs } from './results';
import type { Rules, Run, Timed } from './types';

useModuleInTests(learn);

/** Moves a game on: whatever is due happens on time, and new things are visible 8 ms after they are drawn. */
function run<S extends Timed>(rules: Rules<S>, s: S, clock: { at: number }, until: (s: S) => boolean): S {
  for (let i = 0; i < 100 && !until(s); i++) {
    if (s.showing) s = rules.shown(s, (clock.at += 8));
    else if (s.due !== null) s = rules.tick(s, (clock.at = s.due));
    else throw new Error(`stuck in ${s.phase}`);
  }
  return s;
}

// Recorded by running the owner's own files with a pretend clock. If these fail, the Daily differs from the website.
describe.each(Object.entries(golden))('the Daily for %s is the same as on the website', (day, theirs) => {
  it('Decision', () => {
    const deal = dealer(dailyRandom('decision', day), 10);
    expect(theirs.decision.map(() => deal()).map((q) => [q.picture, q.not, q.word])).toEqual(theirs.decision);
  });
  it('Memory', () => {
    const random = dailyRandom('memory', day);
    expect(theirs.memory.map((_, i) => dealRound(random, i + 1))).toEqual(theirs.memory);
  });
  it('Focus', () => {
    const random = dailyRandom('focus', day);
    expect(theirs.focus.map(() => dealSign(random)).map((x) => [x.waitMs, x.circled])).toEqual(theirs.focus);
  });
});

it('numbers the puzzles from the day the games opened, by the calendar', () => {
  expect(puzzleNumber('2026-10-28')).toBe(1);
  expect(puzzleNumber('2026-12-26')).toBe(60);
  expect(puzzleNumber('2027-04-01')).toBe(156);
  expect(dayOf(new Date(2027, 0, 5, 23, 59))).toBe('2027-01-05');
});

describe('Decision', () => {
  const start = (mode: DecisionState['mode'], seed = 'a') => {
    const clock = { at: 1000 };
    const go = (s: DecisionState) => run(decisionRules, s, clock, (x) => x.phase === 'question' && !x.showing);
    return { clock, go, s: go(beginDecision(mode, false, seeded(seed), clock.at)) };
  };
  it('deals true sentences, never repeats a picture, and never three of a kind', () => {
    for (const questions of [20, Infinity]) {
      const deal = dealer(seeded('x'), questions);
      const list = Array.from({ length: questions === 20 ? 20 : 3000 }, deal);
      for (const [i, q] of list.entries()) {
        expect(q.truth).toBe(q.not ? q.picture !== q.word : q.picture === q.word);
        if (i > 0) expect(q.picture).not.toBe(list[i - 1]!.picture);
        if (i > 1) expect(q.not === list[i - 1]!.not && q.not === list[i - 2]!.not).toBe(false);
      }
      if (questions === 20) expect(new Set(list.map((q) => q.word))).toEqual(new Set(WORDS));
      else expect(list.filter((q) => q.picture === q.word).length / 3000).toBeCloseTo(1 / 3, 1);
    }
  });
  it('counts down for 3.5 seconds and times from when the picture is visible', () => {
    const { s, clock } = start('short');
    expect(clock.at).toBe(1000 + 3500 + 8);
    expect(answerDecision(s, true, s.shownAt - 1)).toBe(s);
    expect(answerDecision(s, true, s.shownAt + 612).reactionMs).toBe(612);
  });
  it('finishes after ten and scores right, wrong and average', () => {
    let { s, clock, go } = start('daily');
    for (let i = 0; i < 10; i++) {
      s = go(s);
      s = answerDecision(s, i === 4 ? !s.question.truth : s.question.truth, (clock.at += 500 + i));
    }
    expect(s).toMatchObject({ phase: 'over', ending: 'finished' });
    expect(decisionRun(s)).toMatchObject({ questions: 10, correct: 9, averageMs: 504.5 });
    expect(s.marks.indexOf(false)).toBe(4);
  });
  it('never changes the picture more than three times a second', () => {
    const { s, clock, go } = start('practice');
    const quick = answerDecision(s, true, s.shownAt + 90);
    expect(quick.phase).toBe('answered');
    expect(quick.reactionMs).toBe(90);
    expect(answerDecision(quick, true, s.shownAt + 100)).toBe(quick);
    clock.at = s.shownAt + 90;
    expect(go(quick).shownAt - s.shownAt).toBeGreaterThanOrEqual(MIN_GAP_MS);
  });
  it('Endless ends at the first mistake or when time runs out, and speeds up every 50', () => {
    expect([0, 49, 50, 349, 350, 900].map(limitAfter)).toEqual([1000, 1000, 900, 400, 300, 300]);
    const { s, clock, go } = start('endless');
    expect(answerDecision(s, !s.question.truth, s.shownAt + 400)).toMatchObject({ phase: 'over', ending: 'mistake' });
    expect(answerDecision(s, s.question.truth, s.shownAt + 1000).phase).toBe('question');
    expect(answerDecision(s, s.question.truth, s.shownAt + 1001)).toMatchObject({ phase: 'over', ending: 'time' });
    let x = s;
    for (let i = 0; i < 50; i++) x = go(answerDecision(x, x.question.truth, (clock.at = x.shownAt + 400)));
    expect(x.due! - x.shownAt).toBe(900);
  });
  it('asks the hidden question again after a break, and remembers the break', () => {
    const { s, clock, go } = start('short');
    const back = go(decisionRules.resume(decisionRules.pause(s), (clock.at += 60_000)));
    expect(back.question).toBe(s.question);
    expect(back).toMatchObject({ interrupted: true, reactionMs: 0, marks: [] });
    expect(decisionRun(back).interrupted).toBe(true);
    expect(decisionRun(s).interrupted).toBeUndefined();
  });
  it('relaxed has no clock and waits for the member', () => {
    let s = beginDecision('short', true, seeded('r'), 0);
    for (let i = 0; i < 10; i++) {
      expect(s).toMatchObject({ phase: 'question', due: null });
      s = nextDecision(answerDecision(s, s.question.truth, 1e9));
    }
    expect(decisionRun(s)).toEqual({ questions: 10, correct: 10, marks: Array(10).fill(true), averageMs: undefined });
    expect(s.phase).toBe('over');
  });
});

describe('Memory', () => {
  const start = (mode: MemoryState['mode']) => {
    const clock = { at: 0 };
    const go = (s: MemoryState) => run(memoryRules, s, clock, (x) => (x.phase === 'ask' && !x.showing) || x.phase === 'over');
    return { clock, go, s: go(beginMemory(mode, false, seeded('m'))) };
  };
  it('grows the set, then adds numbers, then shapes', () => {
    expect([1, 2, 3, 9, 19, 40].map(sizeFor)).toEqual([3, 3, 4, 7, 12, 12]);
    expect([4, 5, 8, 9].map((l) => poolFor(l).length)).toEqual([23, 31, 31, 39]);
    expect(poolFor(9).some((x) => 'IOQ01'.includes(x))).toBe(false);
  });
  it('asks questions with exactly one right answer', () => {
    const random = seeded('fair');
    for (let level = 1; level <= 300; level++) {
      const r = dealRound(random, level);
      const seen = r.options.filter((x) => r.set.includes(x));
      expect(new Set(r.options).size).toBe(r.options.length);
      expect(r.options).toContain(r.answer);
      if (r.missing) {
        expect([...r.rest, r.answer].sort()).toEqual([...r.set].sort());
        expect(seen).toEqual([r.answer]);
      } else expect(seen.length).toBe(r.options.length - 1);
    }
  });
  it('shows the set for its full time, then a short gap', () => {
    const { s } = start('practice');
    expect(s.shownAt).toBe(8 + studyMs(3) + 700 + 8);
    expect(answerMemory(s, s.round.answer, s.shownAt + 900).reactionMs).toBe(900);
  });
  it('Daily climbs every round; Endless climbs only when right and ends after three mistakes', () => {
    let { s, clock, go } = start('daily');
    for (let i = 1; i <= 10; i++) {
      expect(s.level).toBe(i);
      s = go(answerMemory(s, i % 2 ? s.round.answer : 'none', (clock.at += 500)));
    }
    expect(s).toMatchObject({ phase: 'over', ending: 'finished', correct: 5 });
    ({ s, clock, go } = start('endless'));
    s = go(answerMemory(s, s.round.answer, (clock.at += 500)));
    expect(s).toMatchObject({ level: 2, lives: 3 });
    for (let i = 0; i < 3; i++) s = go(answerMemory(s, 'none', (clock.at += 500)));
    expect(s).toMatchObject({ phase: 'over', ending: 'chances', lives: 0, level: 2 });
    expect(memoryRun(s)).toMatchObject({ questions: 4, correct: 1, averageMs: 500 });
  });
  it('after a break shows the same set again, but not a round already answered', () => {
    const { s } = start('endless');
    expect(memoryRules.resume(memoryRules.pause(s), 0)).toMatchObject({ phase: 'study', interrupted: true, round: s.round });
    expect(memoryRun(memoryRules.pause(s)).interrupted).toBe(true);
    const answered = answerMemory(s, 'none', s.shownAt + 1);
    expect(memoryRules.resume(memoryRules.pause(answered), 0).round).not.toBe(s.round);
  });
  it('relaxed waits for the member at every step', () => {
    let s = beginMemory('daily', true, seeded('r'));
    for (let i = 0; i < 10; i++) {
      expect(s).toMatchObject({ phase: 'study', due: null, showing: false });
      s = answerMemory(continueMemory(s), s.round.answer, 0);
      s = continueMemory(s);
    }
    expect(s).toMatchObject({ phase: 'over', correct: 10 });
    expect(memoryRun(s).averageMs).toBeUndefined();
  });
});

describe('Focus', () => {
  const start = (mode: FocusState['mode']) => {
    const clock = { at: 0 };
    const sign = (s: FocusState) => run(focusRules, s, clock, (x) => (x.phase === 'sign' && !x.showing) || x.phase === 'over');
    return { clock, sign, s: sign(beginFocus(mode, false, seeded('f'), 0)) };
  };
  const good = (s: FocusState, clock: { at: number }) =>
    s.sign.circled ? focusRules.tick(s, (clock.at = s.due!)) : pressFocus(s, (clock.at = s.shownAt + 300));

  it('waits 0.7 to 2.3 seconds, and circles about one in four', () => {
    const random = seeded('n');
    const all = Array.from({ length: 4000 }, () => dealSign(random));
    expect(all.every((x) => x.waitMs >= 700 && x.waitMs < 2300)).toBe(true);
    expect(all.filter((x) => x.circled).length / 4000).toBeCloseTo(0.25, 1);
  });
  it('a perfect Daily', () => {
    let { s, clock, sign } = start('daily');
    while (s.phase !== 'over') s = sign(good(s, clock));
    expect(focusRun(s)).toMatchObject({ questions: 30, correct: 30, averageMs: 300, slips: { circle: 0, slow: 0, soon: 0 } });
  });
  it('judges a press by when it was made, not when it arrived', () => {
    let { s, clock, sign } = start('practice');
    while (s.sign.circled) s = sign(good(s, clock));
    expect(pressFocus(s, s.shownAt - 5).last).toBe('soon');
    expect(pressFocus(s, s.shownAt + 1000).last).toBe('hit');
    expect(pressFocus(s, s.shownAt + 1001).last).toBe('slow');
    expect(pressFocus(beginFocus('practice', false, seeded('f'), 0), 100).last).toBe('soon');
    while (!s.sign.circled) s = sign(good(s, clock));
    expect(pressFocus(s, s.shownAt + 200).last).toBe('circle');
  });
  it('Endless gives less time after every ten hits, down to a floor, and three chances', () => {
    let { s, clock, sign } = start('endless');
    while (s.hits < 10) s = sign(good(s, clock));
    expect(s.windowMs).toBe(950);
    while (s.hits < 150) s = sign(good(s, clock));
    expect(s.windowMs).toBe(450);
    for (const left of [2, 1, 0]) {
      while (s.sign.circled) s = sign(good(s, clock));
      s = focusRules.tick(s, (clock.at = s.due!));
      expect(chancesLeft(s)).toBe(left);
      s = sign(s);
    }
    expect(s).toMatchObject({ phase: 'over', ending: 'chances' });
  });
  it('a break is remembered, and the next sign is a new one', () => {
    const { s } = start('daily');
    const back = focusRules.resume(focusRules.pause(s), 5000);
    expect(back).toMatchObject({ phase: 'wait', marks: [] });
    expect(back.sign).not.toBe(s.sign);
    expect(focusRun(back).interrupted).toBe(true);
  });
  it('relaxed asks for an answer to every sign, with no clock', () => {
    let s = beginFocus('daily', true, seeded('r'), 0);
    for (let i = 0; i < 30; i++) {
      expect(s).toMatchObject({ phase: 'sign', due: null });
      s = i === 0 ? (s.sign.circled ? pressFocus : holdFocus)(s, 0) : (s.sign.circled ? holdFocus : pressFocus)(s, 0);
      s = focusRules.tick(s, 0);
    }
    expect(focusRun(s)).toMatchObject({ questions: 30, correct: 29, averageMs: undefined });
  });
});

describe('results', () => {
  const base: Run = { game: 'decision', mode: 'daily', way: 'timed', at: '2026-12-26T10:00:00Z', day: '2026-12-26', questions: 10, correct: 8, marks: [], averageMs: 900 };
  it('keeps only what should count', () => {
    expect(judge(base, 'finished', [])).toBe('first');
    expect(judge(base, 'stopped', [])).toBe('stopped');
    expect(judge({ ...base, mode: 'practice', day: undefined }, 'stopped', [])).toBe('practice');
    expect(judge({ ...base, correct: 0 }, 'finished', [])).toBe('none-right');
    expect(judge(base, 'finished', [{ ...base, way: 'relaxed' }])).toBe('repeat');
    expect(judge({ ...base, day: '2026-12-27', correct: 9 }, 'finished', [base])).toBe('best');
    expect(judge({ ...base, day: '2026-12-27', averageMs: 950 }, 'finished', [base])).toBe('kept');
    expect(judge({ ...base, day: '2026-12-27', way: 'relaxed' }, 'finished', [base])).toBe('first');
  });
  it('an interrupted run never counts: not as a best, not as the day', () => {
    const broken: Run = { ...base, correct: 10, averageMs: 10, interrupted: true };
    expect(judge(broken, 'finished', [])).toBe('interrupted');
    expect(judge(base, 'finished', [broken])).toBe('first');
    expect(bestOf([broken, base])).toBe(base);
  });
  it('saves runs and choices on the device', async () => {
    expect(await finishRun(base, 'finished')).toBe('first');
    expect(await finishRun(base, 'finished')).toBe('repeat');
    expect((await runs.list()).map((e) => e.value)).toEqual([base]);
    expect(await loadPrefs()).toEqual({});
    await savePrefs({ sound: true });
    await savePrefs({ choices: { focus: { mode: 'daily', way: 'sound' } } });
    await savePrefs({ choices: { memory: { mode: 'endless', way: 'timed' } } });
    expect(await loadPrefs()).toEqual({ sound: true, choices: { focus: { mode: 'daily', way: 'sound' }, memory: { mode: 'endless', way: 'timed' } } });
  });
});

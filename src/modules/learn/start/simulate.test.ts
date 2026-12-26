import { writeFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import type { Candidate } from './engine';
import { GROUPS, simulate, type Report, type Score, type Shift } from './simulate';

// The normal suite uses few made-up learners, so the limits are wide. For real numbers:
// LEARNERS=5000 REPORT=report.txt npx vitest run src/modules/learn/start/simulate.test.ts
const learners = Number(process.env.LEARNERS ?? 300);
const percent = (s: Score) => `${(100 * s.exact).toFixed(1)} exact, ${(100 * s.near).toFixed(1)} within one, off by ${s.off.toFixed(2)}`;
const hard = (q: Candidate) => q.subject === 'digital' && q.band >= 5;
/** What happens when the writers were a whole band out. */
const SHIFTS: Record<string, Shift> = {
  'digital 5 and 6 one band easier than labelled': (q) => (hard(q) ? -1 : 0),
  'digital 5 and 6 two bands easier than labelled': (q) => (hard(q) ? -2 : 0),
  'all of digital one band easier': (q) => (q.subject === 'digital' ? -1 : 0),
  'everything one band easier': () => -1,
  'everything one band harder': () => 1,
};
const lines = (name: string, r: Report) => [
  `${name}: ${r.questions.toFixed(1)} questions`,
  `  method ${percent(r.method)}`,
  `  fixed, counted ${percent(r.fixed)}`,
  `  fixed, read with the model ${percent(r.fixedModel)}`,
  ...Object.entries(r.subjects).map(([k, s]) => `  ${k} ${percent(s)}`),
  ...Object.entries(r.sure).filter(([, s]) => s.count).map(([k, s]) => `  "${k}" (${s.count}) ${percent(s)}`),
].join('\n');

it('places made-up learners sensibly, and better than a fixed test of equal length', { timeout: 600_000 }, () => {
  const all = Object.fromEntries(GROUPS.map((g) => [g, simulate(g, learners)])) as Record<(typeof GROUPS)[number], Report>;
  if (process.env.REPORT) {
    const short = [1, 2].map((n) => lines(`typical, ${n} session${n > 1 ? 's' : ''}`, simulate('typical', learners, n)));
    const wrong = Object.entries(SHIFTS).map(([name, shift]) => lines(name, simulate('typical', learners, 3, 'lifelink', shift)));
    writeFileSync(process.env.REPORT, [...short, ...wrong, ...GROUPS.map((g) => lines(g, all[g]))].join('\n'));
  }
  for (const g of GROUPS) {
    expect(all[g].questions, g).toBeLessThanOrEqual(21);
    // Being two or more bands out is the mistake that matters.
    expect(all[g].method.near, g).toBeGreaterThan(0.77);
    expect(all[g].method.near, g).toBeGreaterThan(all[g].fixed.near - 0.05);
  }
  expect(all.typical.questions).toBeLessThan(20);
  expect(all.typical.method.near).toBeGreaterThan(0.87);
  expect(all.typical.method.exact).toBeGreaterThan(0.42);
  expect(all.typical.method.near).toBeGreaterThan(all.typical.fixedModel.near);
  expect(all.lopsided.method.near).toBeGreaterThan(0.84);
  // What the app calls "fairly sure" must deserve it.
  expect(all.typical.sure.good.near).toBeGreaterThan(0.87);
});

it('moves by no more than the error when the hardest digital questions are a band easier than labelled', { timeout: 60_000 }, () => {
  const right = simulate('typical', learners).subjects;
  const wrong = simulate('typical', learners, 3, 'lifelink', SHIFTS['digital 5 and 6 one band easier than labelled']).subjects;
  expect(wrong.digital.off - right.digital.off).toBeLessThan(0.6);
  expect(Math.abs(wrong.language.off - right.language.off)).toBeLessThan(0.15);
});

it('gives the same numbers for the same seed', () => {
  expect(simulate('typical', 20)).toEqual(simulate('typical', 20));
});

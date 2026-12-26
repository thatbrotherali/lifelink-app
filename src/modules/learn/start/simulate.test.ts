import { writeFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { GROUPS, simulate, type Report, type Score } from './simulate';

// The normal suite uses few made-up learners, so the limits are wide. For real numbers:
// LEARNERS=5000 REPORT=report.txt npx vitest run src/modules/learn/start/simulate.test.ts
const learners = Number(process.env.LEARNERS ?? 300);
const percent = (s: Score) => `${(100 * s.exact).toFixed(1)} exact, ${(100 * s.near).toFixed(1)} within one`;
const lines = (name: string, r: Report) => [
  `${name}: ${r.questions.toFixed(1)} questions`,
  `  method ${percent(r.method)}`,
  `  fixed, counted ${percent(r.fixed)}`,
  `  fixed, read with the model ${percent(r.fixedModel)}`,
  ...Object.entries(r.sure).filter(([, s]) => s.count).map(([k, s]) => `  "${k}" (${s.count}) ${percent(s)}`),
].join('\n');

it('places made-up learners sensibly, and better than a fixed test of equal length', { timeout: 600_000 }, () => {
  const all = Object.fromEntries(GROUPS.map((g) => [g, simulate(g, learners)])) as Record<(typeof GROUPS)[number], Report>;
  if (process.env.REPORT) {
    const short = [1, 2].map((n) => lines(`typical, ${n} session${n > 1 ? 's' : ''}`, simulate('typical', learners, n)));
    writeFileSync(process.env.REPORT, [...short, ...GROUPS.map((g) => lines(g, all[g]))].join('\n'));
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

it('gives the same numbers for the same seed', () => {
  expect(simulate('typical', 20)).toEqual(simulate('typical', 20));
});

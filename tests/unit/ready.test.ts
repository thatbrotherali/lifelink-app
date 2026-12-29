import { describe, expect, it } from 'vitest';
import { fitNow, isCurrent, stillNeeded, type Held } from '@/core';
import { lastDay, list, passes, stateOf, testOf } from '@/modules/skills/data';
import { jobs } from '@/modules/credits/town';

const T = '2026-12-29';
const h = (id: string, more: Partial<Held> = {}): Held => ({ id, proof: 'test', at: T, ...more });

describe('who may do which job', () => {
  it('opens a job only with a certificate that is valid and that somebody has checked', () => {
    expect(stillNeeded([['food']], [h('food')], T)).toEqual([]);
    expect(stillNeeded([['food']], [h('food', { proof: 'told' })], T)).toEqual([['food']]);
    expect(isCurrent(h('food', { until: '2026-12-29' }), T)).toBe(true);
    expect(isCurrent(h('food', { until: '2026-12-28' }), T)).toBe(false);
    // Either of two is enough.
    expect(stillNeeded([['ndis-screening', 'police-check'], ['first-aid']], [h('police-check', { proof: 'checked' })], T)).toEqual([['first-aid']]);
  });
  it('asks about being fit once a week, and does not trust a day in the future', () => {
    expect(fitNow({ day: '2026-12-23', answer: 'yes' }, T)).toBeDefined();
    expect(fitNow({ day: '2026-12-22', answer: 'yes' }, T)).toBeUndefined();
    expect(fitNow({ day: '2026-12-30', answer: 'yes' }, T)).toBeUndefined();
  });
  it('knows every certificate that a job asks for, and tests alone open the 11 jobs named in paper V6', () => {
    const ids = new Set(list.map((q) => q.id));
    const tests = new Set(list.filter((q) => q.kind === 'test').map((q) => q.id));
    for (const j of jobs) for (const id of j.requires.flat()) expect(ids.has(id), `${j.id}: ${id}`).toBe(true);
    expect(jobs.filter((j) => !j.requires.length).map((j) => j.id).sort()).toEqual(['accessibility-tester', 'stage-sound-technician']);
    expect(jobs.filter((j) => j.requires.length && j.requires.every((g) => g.some((id) => tests.has(id))))).toHaveLength(11);
    // Nothing with a high risk opens by a test on a screen alone.
    expect(jobs.filter((j) => (j as unknown as { risk: string }).risk === 'high' && j.requires.every((g) => g.some((id) => tests.has(id))))).toEqual([]);
  });
});
describe('a test', () => {
  const food = testOf('food')!;
  const but = (...wrong: number[]) => food.questions.map((_, i) => !wrong.includes(i));
  it('is passed with 7 of 8, but never with a mistake about safety', () => {
    const easy = food.questions.findIndex((q) => !q.must);
    const hard = food.questions.findIndex((q) => q.must);
    expect(passes(food, but())).toBe(true);
    expect(passes(food, but(easy))).toBe(true);
    expect(passes(food, but(hard))).toBe(false);
    expect(passes(food, food.questions.map((_, i) => i < 6))).toBe(false);
    expect(passes(food, [true])).toBe(false);
  });
  it('is valid for a year, says so in time, and shows when it has ended', () => {
    const q = list.find((x) => x.id === 'food')!;
    expect(lastDay(q, '2026-12-29')).toBe('2027-12-28');
    expect(lastDay(q, '2028-02-29')).toBe('2029-02-28');
    expect(stateOf(h('food', { until: '2027-12-28' }), T)).toBe('current');
    expect(stateOf(h('food', { until: '2027-02-01' }), T)).toBe('soon');
    expect(stateOf(h('food', { until: '2026-12-01' }), T)).toBe('ended');
    expect(stateOf(h('white-card', { proof: 'told' }), T)).toBe('told');
  });
});

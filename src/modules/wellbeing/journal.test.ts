import { describe, expect, it } from 'vitest';
import { getStore, vault } from '@/core';
import { openVaultInTests, useModuleInTests } from '@/test';
import { momentAt } from './breathing';
import { offersSupport } from './care';
import wellbeing from './index';
import { addDays, daysUntil, entries, isPast, parseSleep } from './journal';
import { observe } from './observations';
import { daysOf } from './parts/LookBack';
import { strings } from './strings';
import { asText, buildSummary } from './summary';
import type { Entry } from './types';

useModuleInTests(wellbeing);
const at = '2026-12-26T09:00:00.000Z';
const days = daysUntil('2026-12-26', 7);
const map = (all: Partial<Entry>[]) => new Map(all.map((e, i) => [days[i]!, { at, ...e }]));

it('keeps everything in the private space', async () => {
  expect(new Set(Object.values(wellbeing.stores!))).toEqual(new Set(['private']));
  await openVaultInTests();
  await entries.put('2026-12-26', { at, note: 'zanzibar' });
  vault.lock();
  await expect(entries.get('2026-12-26')).rejects.toThrow();
  expect(await getStore('wellbeing', 'entries').count()).toBe(1);
});

it('counts days across months, years and changes of the clocks', () => {
  expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
  expect(addDays('2026-03-29', 1)).toBe('2026-03-30');
  expect(addDays('2028-03-01', -1)).toBe('2028-02-29');
  expect(days[0]).toBe('2026-12-20');
  expect(daysOf('week', 1, '2026-12-26').at(-1)).toBe('2026-12-19');
  const february = daysOf('month', 1, '2027-03-31');
  expect([february[0], february.at(-1), february.length]).toEqual(['2027-02-01', '2027-02-28', 28]);
  expect(daysOf('month', 12, '2026-12-26')[0]).toBe('2025-12-01');
});

it('reads hours as people type them', () => {
  expect(['7', '6,5', ' 6.5 ', '0', '7.1', '24'].map(parseSleep)).toEqual([7, 6.5, 6.5, 0, 7, 24]);
  for (const bad of ['', ' ', '25', '-1', 'eight', '7h']) expect(parseSleep(bad)).toBeUndefined();
});

describe('observations', () => {
  it('compares only with at least three days on each side, a clear difference, and the counts', () => {
    const tired = (sleep: number) => ({ sleep, energy: 'tired' as const });
    const other = (sleep: number) => ({ sleep, energy: 'lively' as const });
    expect(observe(map([tired(5), tired(5), tired(6), other(8), other(7), other(8)]), days)).toEqual([
      { key: 'sleep', params: { days: 6, low: 5, high: 8, average: 6.5 } },
      { key: 'tired.less', params: { with: 3, without: 3, a: 5.3, b: 7.7 } },
    ]);
    expect(observe(map([tired(9), tired(9), tired(9), other(7), other(7), other(7)]), days)[1]!.key).toBe('tired.more');
    expect(observe(map([tired(5), tired(5), other(8), other(8), other(8)]), days).map((o) => o.key)).toEqual(['sleep']);
    expect(observe(map([tired(7), tired(7), tired(7), other(7.25), other(7.25), other(7.25)]), days).map((o) => o.key)).toEqual(['sleep']);
  });
  it('leaves out days without both parts, and days outside the time shown', () => {
    const all = map([{ energy: 'tired' }, { sleep: 4 }, { sleep: 5, energy: 'tired' }, { sleep: 5, energy: 'tired' }, { sleep: 9, energy: 'lively' }, { sleep: 9, energy: 'lively' }, { sleep: 9, energy: 'lively' }]);
    expect(observe(all, days).map((o) => o.key)).toEqual(['sleep']);
    expect(observe(all, daysUntil('2020-01-07', 7))).toEqual([]);
    expect(observe(new Map(), days)).toEqual([]);
  });
});

it('offers support for words about not wanting to live, and stays quiet for ordinary ones', () => {
  for (const s of ['I want to die', 'thinking about suicide', "I don’t want to be here", 'I hurt myself again', 'Everyone is better off without me', 'self-harm']) expect(offersSupport(s), s).toBe(true);
  for (const s of ['', 'I cut the bread', 'dying to see the film', 'The plant died', 'I hurt my knee', 'want to live by the sea']) expect(offersSupport(s), s).toBe(false);
});

it('breathing follows the pace, never holds, and ends after a breath out', () => {
  expect(momentAt(0, 'slow', 1)).toEqual({ phase: 'in', left: 4, remaining: 60 });
  expect(momentAt(3.9, 'slow', 1)).toMatchObject({ phase: 'in', left: 1 });
  expect(momentAt(4, 'slow', 1)).toMatchObject({ phase: 'out', left: 6 });
  expect(momentAt(59.9, 'slow', 1)).toMatchObject({ phase: 'out', left: 1 });
  expect(momentAt(60, 'slow', 1)).toBeUndefined();
  expect(momentAt(63.9, 'even', 1)).toMatchObject({ phase: 'out' });
  expect(momentAt(64, 'even', 1)).toBeUndefined();
});

it('knows which appointments are over', () => {
  const now = new Date('2026-12-26T12:00:00');
  expect(isPast({ who: 'x', day: '2026-12-26' }, now)).toBe(false);
  expect(isPast({ who: 'x', day: '2026-12-26', time: '11:30' }, now)).toBe(true);
  expect(isPast({ who: 'x', day: '2026-12-25' }, now)).toBe(true);
});

it('puts only what was chosen in the summary, and notes only when asked', () => {
  const data = {
    days, entries: map([{ sleep: 6, mood: 'low', note: 'private words' }]),
    medicines: [{ key: 'a', value: { name: 'Example tablets', amount: 'as on label' } }],
    appointments: [{ key: 'b', value: { who: 'Dr Example', day: '2027-01-04', time: '09:30' } }],
  };
  const all = { journal: true, medicines: true, appointments: true, notes: false };
  const text = asText(['Title'], buildSummary(data, all));
  for (const s of ['1 of 7 days', 'Low', 'Example tablets | as on label', 'Dr Example']) expect(text).toContain(s);
  expect(text).not.toContain('private words');
  expect(asText([], buildSummary(data, { ...all, notes: true }))).toContain('private words');
  expect(buildSummary(data, { journal: false, medicines: false, appointments: false, notes: false })).toEqual([]);
});

it('never mentions weight, calories, targets, streaks or scores as something to reach', () => {
  const text = Object.entries(strings.en).filter(([k]) => !k.startsWith('wellbeing.about')).map(([, v]) => v).join('\n');
  expect(text).not.toMatch(/weight(?! rest)|calorie|diet|streak|goal|target|score|well done|great job|keep it up/i);
});

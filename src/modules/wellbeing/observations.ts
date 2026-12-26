/**
 * Plain sentences about what was written down. They count and average; they do not explain, judge, score or
 * advise, and each shows the numbers it rests on.
 */
import type { ByDay } from './journal';
import type { Day, Entry } from './types';

/** On each side of a comparison. With fewer, one odd night would decide it. */
export const ENOUGH = 3;
/** Hours. Smaller differences are less than people can tell when they write down their sleep. */
const CLEAR = 0.5;

export interface Observation {
  /** Text: `wellbeing.see.<key>` */
  key: string;
  params: Record<string, number>;
}
const round = (n: number) => Math.round(n * 10) / 10;
const mean = (all: number[]) => all.reduce((a, b) => a + b, 0) / all.length;

export function observe(entries: ByDay, days: Day[]): Observation[] {
  const all = days.flatMap((d) => entries.get(d) ?? []);
  const out: Observation[] = [];
  const nights = all.flatMap((e) => (e.sleep === undefined ? [] : [e.sleep]));
  if (nights.length >= ENOUGH)
    out.push({ key: 'sleep', params: { days: nights.length, low: Math.min(...nights), high: Math.max(...nights), average: round(mean(nights)) } });

  const compare = (key: string, has: (e: Entry) => boolean | undefined) => {
    const known = all.filter((e) => e.sleep !== undefined && has(e) !== undefined);
    const yes = known.filter((e) => has(e)).map((e) => e.sleep!);
    const no = known.filter((e) => !has(e)).map((e) => e.sleep!);
    if (yes.length < ENOUGH || no.length < ENOUGH) return;
    const [a, b] = [round(mean(yes)), round(mean(no))];
    if (Math.abs(mean(yes) - mean(no)) < CLEAR || a === b) return;
    out.push({ key: `${key}.${a < b ? 'less' : 'more'}`, params: { with: yes.length, without: no.length, a, b } });
  };
  compare('tired', (e) => e.energy && (e.energy === 'tired' || e.energy === 'very-tired'));
  compare('low', (e) => e.mood && (e.mood === 'low' || e.mood === 'very-low'));
  return out;
}

/** Repeatable random numbers, and the Daily puzzle. These match the owner's website, so a Daily is the same puzzle there. */

/** Gives a number from 0 up to, not including, 1. */
export type Random = () => number;

function hash(text: string): number {
  let h = 1779033703 ^ text.length;
  for (let i = 0; i < text.length; i++) {
    h = Math.imul(h ^ text.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return h >>> 0;
}

/** mulberry32. The same seed always gives the same numbers. */
export function seeded(seed: string): Random {
  let a = hash(seed);
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let x = Math.imul(a ^ (a >>> 15), 1 | a);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

/** A new array in random order. */
export function shuffled<T>(list: readonly T[], random: Random): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

/** The member's own calendar date, such as "2026-12-26". */
export function dayOf(date: Date): string {
  const two = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
}

/** Puzzle 1 was 28 October 2026, the day the owner's games opened. */
export function puzzleNumber(day: string): number {
  return Math.round((Date.parse(day) - Date.parse('2026-10-28')) / 86_400_000) + 1;
}

export const dailyRandom = (game: string, day: string): Random => seeded(`pow-${game}-${day}`);

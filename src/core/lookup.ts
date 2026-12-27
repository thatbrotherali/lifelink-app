import type { Findable } from './module';

const SMALL = new Set(('a an and any are at be can cannot could did do does for from get give go has have help how i if in is it its ' +
  'know like me my near need of on one or our out please should show some tell that the them there they this to up us want was we what when where which who why will with would you your not no feel feeling make find im i\'m really very some someone something').split(' '));
const plain = (s: string) => s.normalize('NFKD').replace(/\p{M}/gu, '').replace(/[’']/g, '').toLowerCase();
const wordsOf = (s: string) => plain(s).split(/[^\p{L}\p{N}]+/u).filter(Boolean);
/** "lawyers" and "lawyer", "paying" and "pay": enough for finding things, not grammar. */
const stem = (w: string) => (w.length > 4 ? w.replace(/(ing|ies|es|ed|s)$/u, '') : w);

/** For whole sentences: the more of the meaningful words fit, the higher. Nothing leaves the device. */
export function bestMatches<T extends Findable>(items: T[], sentence: string, most = 6): T[] {
  const wanted = [...new Set(wordsOf(sentence).filter((w) => !SMALL.has(w) && w.length > 1).map(stem))];
  if (!wanted.length) return [];
  const scored = items.map((item, order) => {
    const title = wordsOf(item.title).map(stem);
    const other = wordsOf(`${item.detail ?? ''} ${item.words ?? ''}`).map(stem);
    let score = 0;
    for (const w of wanted) {
      const fits = (x: string) => x === w || (w.length > 3 && x.startsWith(w));
      if (title.some(fits)) score += 3;
      else if (other.some(fits)) score += 2;
    }
    return { item, order, score: score / Math.sqrt(1 + title.length / 12) };
  });
  const top = Math.max(0, ...scored.map((s) => s.score));
  const seen = new Set<string>();
  return scored.filter((s) => s.score > 0 && s.score >= top * 0.55)
    .sort((a, b) => b.score - a.score || a.order - b.order)
    .filter(({ item }) => !seen.has(item.to) && seen.add(item.to)).slice(0, most).map((s) => s.item);
}

const plain = (s: string) => s.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase();

/** Every word typed must begin a word somewhere. Matches in the title come first, and the earliest of those. */
export function search<T extends { title: string; detail?: string; words?: string }>(items: T[], text: string): T[] {
  const words = plain(text).split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  if (words.length === 0) return [];
  const starts = (where: string, w: string) => ` ${where}`.search(new RegExp(`[^\\p{L}\\p{N}]${w}`, 'u'));
  return items
    .flatMap((item, order) => {
      const title = plain(item.title);
      const all = `${title} ${plain(`${item.detail ?? ''} ${item.words ?? ''}`)}`;
      if (!words.every((w) => starts(all, w) >= 0)) return [];
      const inTitle = words.filter((w) => starts(title, w) >= 0).length;
      const first = title.startsWith(words[0]!) ? 1 : 0;
      return [{ item, score: inTitle * 2 + first, order }];
    })
    .sort((a, b) => b.score - a.score || a.order - b.order)
    .map((m) => m.item);
}

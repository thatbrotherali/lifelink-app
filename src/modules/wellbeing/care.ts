/**
 * Whether to put the "Talk to someone" card beside a note. This looks for a few words, on this device, while
 * the note is on screen. The answer is not kept, counted, logged or sent, and nothing else depends on it.
 * It misses a great deal and is sometimes wrong, which is why the card is always on the page as well.
 */
const WORDS = [
  /\bsuicid/, /\bkill(ing)? myself\b/, /\bend(ing)? (it all|my life)\b/, /\btak(e|ing) my (own )?life\b/, /\b(want|wish|wanted|going) to die\b/, /\bwish i (was|were) dead\b/,
  /\bbetter off (dead|without me)\b/, /\b(don'?t|do not|didn'?t) want to (live|be alive|be here|wake up)\b/, /\bno reason to live\b/, /\bself[- ]?harm/,
  /\b(hurt|hurting|harm|harming|cut|cutting) myself\b/,
];
export const offersSupport = (note: string): boolean => {
  const text = note.toLowerCase().replaceAll('’', "'");
  return WORDS.some((w) => w.test(text));
};

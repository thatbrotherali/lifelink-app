/**
 * Other headlines to put beside a story. LifeLink knows only headlines, so it compares their words, on this device, and says
 * which word it found. Nothing is learned about the reader and nothing is ranked by how much it is read.
 */
import type { Story } from './stories';

const COMMON = new Set(('afraid change changes communities community history risk risks share shared about after again against ahead also amid among another around away back been before behind being best better between bids biggest both brings call calls come comes could does down during each even ever every faces fall find finds first five four from gets give gives goes good grab great have help helps here high home into just keep know known large last late latest leader leave less life like likely live long look made make makes making many matter mean means more most much must near need never news next number once only open other over part people place plan plans push raises real research reveals rise says scientists should show shows since some still story struggle study such take takes than that their them then there these they thing think this those three through time today told turn under until used using very want warns ways week well were what when where which while will with within without work workers world would year years your 2024 2025 2026 2027').split(' '));
const plain = (word: string) => word.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
/** The words of a headline that say what it is about, by their plain form. "forests" and "forest" count as one. */
export function topicWords(title: string): Map<string, string> {
  const words = title.split(/[^\p{L}\p{N}]+/u).filter((w) => w.length >= 4 && !/^\d+$/.test(w) && !COMMON.has(plain(w)));
  return new Map(words.map((w) => [plain(w).replace(/s$/, ''), w]));
}
export interface Related { story: Story; /** The word both headlines have, as this one writes it. Missing when only the region is the same. */ word?: string }

/** Same word first, then the same region, each newest first as they come. */
export function relatedTo(story: Story, all: readonly Story[], most = 3): Related[] {
  const mine = topicWords(story.title);
  const others = all.filter((s) => s.id !== story.id);
  const found = others.flatMap((s): Related[] => {
    const word = [...topicWords(s.title)].find(([key]) => mine.has(key))?.[1];
    return word ? [{ story: s, word }] : [];
  });
  const near = others.filter((s) => !found.some((f) => f.story === s) && s.regions.some((r) => story.regions.includes(r)));
  return [...found, ...near.map((s) => ({ story: s }))].slice(0, most);
}

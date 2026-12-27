/** From a member's own words to a place in LifeLink, on this device. Without an AI, and for the rows beside what an AI says. */
import type { Findable } from './module';
import { ASKS_HOW, FIRST_NEEDS, mendAll, plainText, readNeeds, type Need } from './needs';
import { urgencyOf } from './urgent';

const SMALL = new Set(('a an and any are at be can cannot could did do does for from get give go has have help how i if in is it its ive ' +
  'know like me my near need of on one or our out please should show some tell that the them there they this to up us want was we what when where which who why will with would you your not no feel feeling make find im really very someone something ' +
  'cant dont wont lost lot best better good way time today now just old new bit put think thing things got getting so too about lifelink app he she him her his am been being by as but').split(' '));
/** "lawyers" and "lawyer", "paying" and "pay": enough for finding things, not grammar. */
const stem = (w: string) => (w.length > 4 ? w.replace(/(ing|ies|es|ed|s)$/u, '') : w);
const wordsOf = (s: string) => plainText(s).split(' ').filter(Boolean);
/** Other words LifeLink uses for the same thing. */
const ALSO: [RegExp, string][] = [
  [/\b(stress|stressed|anxious|anxiety|panic|worried|calm|relax|relaxing|overwhelmed)\b/, 'calm breathing'], [/\b(cant|trouble|hard to) (sleep|sleeping)\b|\binsomnia\b/, 'calm breathing'],
  [/\b(lonely|alone|friends|meet people)\b/, 'community'], [/\bmaths?\b/, 'maths math'], [/\b(songs?|soul|jazz|tunes)\b/, 'music radio'],
  [/\b(writing|letters|text|print) (\w+ )?(bigger|larger|small|smaller)\b|\b(bigger|larger) (\w+ )?(writing|letters|text|print)\b|\bcant (read|see) (this|the (screen|writing|text))\b/, 'bigger letters'],
  [/\b(buy|buying|sell|selling|shop|shopping|second hand|order online|purchase)\b/, 'shop'], [/\b(who won|cricket|football|rugby|match score|scores?|election results?)\b/, 'news'],
  [/\b(cv|resume|curriculum)\b/, 'cv'], [/\b(headlines?|the news|happening in the world)\b/, 'news'],
];

/** For whole sentences: the more of the meaningful words fit, the higher. An item that fits only a small part is left out. Nothing leaves the device. */
export function bestMatches<T extends Findable>(items: T[], sentence: string, most = 6): T[] {
  // "How do volcanoes work" is not about work.
  const text = ((s) => (ASKS_HOW.test(s) ? s.replace(/ works?$/, '') : s))(mendAll(sentence));
  const said = [...new Set(text.split(' ').filter((w) => !SMALL.has(w) && w.length > 1).map(stem))];
  const extra = [...new Set(ALSO.flatMap(([when, words]) => (when.test(text) ? words.split(' ') : [])).map(stem))].filter((w) => !said.includes(w));
  if (!said.length && !extra.length) return [];
  const scored = items.map((item, order) => {
    const title = wordsOf(item.title).map(stem);
    const other = wordsOf(`${item.detail ?? ''} ${item.words ?? ''}`).map(stem);
    const worth = (w: string): number => {
      const fits = (x: string) => x === w || (w.length > 3 && x.startsWith(w));
      return title.some(fits) ? 3 : other.some(fits) ? 2 : 0;
    };
    const own = said.map(worth);
    const also = extra.map(worth);
    const part = own.filter(Boolean).length / Math.max(1, said.length);
    const score = [...own, ...also].reduce((a, b) => a + b, 0) / Math.sqrt(1 + title.length / 12);
    // One word out of three or more says little, unless LifeLink has its own word for it.
    return { item, order, score: part > 0.34 || said.length < 3 || also.some(Boolean) ? score : 0 };
  });
  const top = Math.max(0, ...scored.map((s) => s.score));
  const seen = new Set<string>();
  return scored.filter((s) => s.score > 0 && s.score >= top * 0.6)
    .sort((a, b) => b.score - a.score || a.order - b.order)
    .filter(({ item }) => !seen.has(item.to) && seen.add(item.to)).slice(0, most).map((s) => s.item);
}

/** What LifeLink itself answers. */
export interface Found<T extends Findable = Findable> {
  needs: Need[];
  /** Numbers to call for these needs, the best first. */
  calls: T[];
  /** Pages, help before anything else. */
  rows: T[];
  /** Only when nothing fits: the help topics, those that may be meant first. */
  topics: T[];
}
/** One more about violence, because some lines are for women or for men only. */
const mostCalls = (n: Need) => (n === 'safety' ? 4 : 3);
/** A line for people who are in despair, whatever it is called. */
const CRISIS = /crisis|suicid|lifeline|samaritans|valoriza/i;
/** A line for one group of people never leads for someone who did not say they belong to it. */
const FOR_SOME = /aboriginal|torres strait|first nations|m[aā]ori|veterans?|travellers?/i;
/** A sentence about a need leads with whom to call. One about something else never does. */
export function answerFor<T extends Findable>(items: T[], sentence: string, most = 6): Found<T> {
  const urgency = urgencyOf(sentence);
  const read = readNeeds(sentence);
  const { hints } = read;
  // In danger of life nothing else is worth reading: no lessons, no news, and never "Someone has died".
  if (urgency === 'life' || urgency === 'self') {
    const lines = urgency === 'self' ? items.filter((i) => i.call && i.needs?.includes('health') && CRISIS.test(`${i.title} ${i.detail ?? ''}`)) : [];
    const page = items.find((i) => !i.call && i.needs?.[0] === 'health');
    return { needs: ['health'], calls: lines.slice(0, 2), rows: page ? [page] : [], topics: [] };
  }
  const needs = urgency === 'danger' && !read.needs.length ? (['safety'] as Need[]) : read.needs;
  const topicOf = (n: Need) => items.find((i) => !i.call && i.needs?.[0] === n);
  if (needs.length) {
    const [first, ...others] = needs as [Need, ...Need[]];
    const words = new Set(mendAll(sentence).split(' ').filter((w) => !SMALL.has(w) && w.length > 3).map(stem));
    const near = (i: T) => wordsOf(`${i.title} ${i.detail ?? ''}`).map(stem).filter((w) => words.has(w)).length;
    /** Services for which this is the main thing come first, a line of their own before a general number, then those whose words fit. */
    const callable = (n: Need) => items.filter((i) => i.call && i.needs?.includes(n))
      .map((i, order) => ({ i, order, rank: (i.needs![0] === n ? 10 : 0) - (i.callFor ? 5 : 0) - (FOR_SOME.test(`${i.title} ${i.detail ?? ''}`) && !FOR_SOME.test(sentence) ? 20 : 0) + near(i) })).sort((a, b) => b.rank - a.rank || a.order - b.order).map((x) => x.i);
    const once = <X extends T>(list: X[], key: (x: X) => string) => list.filter((x, i) => list.findIndex((y) => key(y) === key(x)) === i);
    const main = callable(first);
    const second = others.flatMap((n) => callable(n).slice(0, main.length ? 1 : 2));
    const calls = once([...main.slice(0, mostCalls(first) - (second.length && first !== 'safety' ? 1 : 0)), ...second, ...main], (x) => x.call!).slice(0, mostCalls(first));
    const pages = needs.flatMap((n) => topicOf(n) ?? []);
    const events = items.filter((i) => !i.call && i.event && i.needs?.includes(first));
    const rest = bestMatches(items.filter((i) => !i.call && !i.needs && !i.to.startsWith('/news')), sentence, 2);
    return { needs, calls, rows: once([...pages.slice(0, 1), ...events, ...pages.slice(1), ...rest], (x) => x.to).slice(0, most), topics: [] };
  }
  // Someone may look for a service by its name. The number then stands on its page.
  const rows = bestMatches(items, sentence, most);
  // Someone who speaks of themselves and is not understood may need help. A question about the world does not.
  const wanted = hints.length || /\b(i|im|ive|me|my|we|us|our|help|need)\b/.test(mendAll(sentence)) ? [...hints.slice(0, 3), ...FIRST_NEEDS] : [];
  return { needs, calls: [], rows, topics: rows.length ? [] : [...new Set(wanted)].flatMap((n) => topicOf(n) ?? []).slice(0, 6) };
}

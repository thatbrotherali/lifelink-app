import type { LearningItem, Notice, TopicId } from './types';

export interface Filter {
  text: string;
  topic?: TopicId;
  offline?: boolean;
  noSignIn?: boolean;
}

const plain = (s: string) => s.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase();

/** Every word typed must appear somewhere. Matches in the title come first. */
export function search(items: LearningItem[], filter: Filter, topicName: (t: TopicId) => string): LearningItem[] {
  const words = plain(filter.text).split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  const matches: { item: LearningItem; score: number }[] = [];
  for (const item of items) {
    if (filter.topic && !item.topics.includes(filter.topic)) continue;
    if (filter.offline && !item.offline) continue;
    if (filter.noSignIn && item.signIn === 'unknown') continue;
    const title = plain(item.title);
    const all = plain([item.title, item.summary, item.keywords, item.provider, ...item.outcomes, ...item.topics.map(topicName)].join(' '));
    if (!words.every((w) => all.includes(w))) continue;
    matches.push({ item, score: words.filter((w) => title.includes(w)).length });
  }
  return matches.sort((a, b) => b.score - a.score).map((m) => m.item);
}

export const currentNotices = (notices: Notice[], now: Date): Notice[] =>
  notices.filter((n) => now.getTime() < Date.parse(n.until));

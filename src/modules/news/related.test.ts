import { expect, it } from 'vitest';
import { relatedTo, topicWords } from './related';
import type { Story } from './stories';

const s = (id: string, title: string, regions: string[] = []): Story => ({ id, title, regions, url: 'https://x.test/', source: 'X', author: '', published: '2026-12-26T00:00:00Z' });

it('keeps the words that say what a headline is about', () => {
  expect([...topicWords('What the latest study says about forests in Zambia').keys()]).toEqual(['forest', 'zambia']);
});
it('puts the same word first and says which, then the same region, and never the story itself', () => {
  const story = s('a', 'Forests return to Zambia', ['africa']);
  const all = [story, s('b', 'Elections in Ghana', ['africa']), s('c', 'A forest fire in Chile', ['americas']), s('d', 'Snow in Japan', ['asia'])];
  expect(relatedTo(story, all).map((r) => [r.story.id, r.word])).toEqual([['c', 'forest'], ['b', undefined]]);
});
it('stops after three', () => {
  const all = Array.from({ length: 6 }, (_, i) => s(`s${i}`, `Gorilla ${i}`));
  expect(relatedTo(all[0]!, all)).toHaveLength(3);
});

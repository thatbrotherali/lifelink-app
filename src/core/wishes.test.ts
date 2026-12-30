import { expect, it } from 'vitest';
import '@/app/registry';
import { allFindables, bestMatches } from '@/core';

// Someone who simply feels like something is taken there at once, and never to a help page.
it.each([
  ["I'm bored", '/media'], ['something funny', '/media'], ['something to watch', '/media/film'], ['read a book', '/media/book'],
  ['a game to play', '/learn/games'], ['listen to a podcast', '/media/podcast'], ['play music', '/media/music'],
  ['I want to call my mum', '/messages'], ['message a friend', '/messages'], ['send a photo to Ben', '/messages'],
  ['I want to buy shoes', '/market'], ['sell my bike', '/market'], ['buy vegetables', '/market'],
])('"%s" leads to %s', async (said, to) => {
  const [first] = bestMatches(await allFindables(), said);
  expect(first?.to).toMatch(new RegExp(`^${to}`));
});

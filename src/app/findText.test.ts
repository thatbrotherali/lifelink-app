import { expect, it } from 'vitest';
import { search } from './findText';

const items = [{ title: 'Settings', detail: 'Text size and lock' }, { title: 'Breathe', words: 'music song' }, { title: 'Slow breathing' }, { title: 'Café de l’été' }];
it('finds by the start of any word, titles first, and ignores accents', () => {
  expect(search(items, 'brea').map((i) => i.title)).toEqual(['Breathe', 'Slow breathing']);
  expect(search(items, 'text size').map((i) => i.title)).toEqual(['Settings']);
  expect(search(items, 'cafe ete')).toHaveLength(1);
  expect(search(items, 'song')).toHaveLength(1);
  expect(search(items, 'ong')).toEqual([]);
  expect(search(items, ' .*( ')).toEqual([]);
});

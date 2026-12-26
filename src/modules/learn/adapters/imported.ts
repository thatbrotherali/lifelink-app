/** Imported: files the member opened from their own device. */
import { books, type Book } from '../library';
import type { ItemRef, LearningItem } from '../types';
import { idOf, type ProviderAdapter } from './types';

const toItem = (id: string, b: Book): LearningItem => ({
  ref: `imported:${id}`,
  title: b.title,
  summary: '',
  outcomes: [],
  topics: [],
  keywords: '',
  kind: 'course',
  level: 'not-stated',
  minutes: null,
  provider: b.publisher ?? b.creator ?? '',
  country: null,
  language: b.language ?? '',
  cost: 'free',
  signIn: 'not-needed',
  licence: { name: b.rights ?? '', url: b.licenceUrl ?? null },
  attribution: b.creator ?? '',
  offline: true,
  notices: [],
});

export const importedAdapter: ProviderAdapter = {
  kind: 'imported',
  list: async () => (await books.list()).filter((e) => e.value.ready).map((e) => toItem(e.key, e.value)),
  async find(ref: ItemRef) {
    const book = await books.get(idOf(ref));
    return book?.ready ? toItem(idOf(ref), book) : undefined;
  },
  destination: async (ref) => ({ type: 'internal', path: `/learn/file/${idOf(ref)}` }),
};

/** Learning files the member opened. Kept on this device only. */
import { createLibrary } from '@/ui/reader/library';
import { progress } from './progress';

export { pageKey, type Book, type Omitted } from '@/ui/reader/library';

export const library = createLibrary('learn', '/learn/file', (id) => progress.delete(`imported:${id}`));
export const { books, pages, pictures, removeBook, removeUnfinished } = library;

/** The member's own books. Kept on this device only. */
import { getStore } from '@/core';
import { createLibrary } from '@/ui/reader/library';

/** Where the member stopped reading. */
export interface Place {
  page: number;
  block: number;
  at: string;
}
export const places = getStore<Place>('create', 'places');
export const library = createLibrary('create', '/create/book', (id) => places.delete(id));
export const { books } = library;

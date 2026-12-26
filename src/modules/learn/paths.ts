import type { ItemRef } from './types';

/** The LifeLink page about an item. */
export function pathOf(ref: ItemRef): string {
  const cut = ref.indexOf(':');
  const id = encodeURIComponent(ref.slice(cut + 1));
  const kind = ref.slice(0, cut);
  return kind === 'carried' ? `/learn/course/${id}` : kind === 'imported' ? `/learn/file/${id}` : `/learn/item/${id}`;
}
export const notesPath = (ref: ItemRef): string => `/learn/notes/${encodeURIComponent(ref)}`;
export const stepPath = (course: string, lesson: string, step: number): string =>
  `/learn/course/${course}/${lesson}/${step + 1}`;

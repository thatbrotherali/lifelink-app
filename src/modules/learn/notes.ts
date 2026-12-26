import { getStore } from '@/core';
import type { ItemRef } from './types';

export interface Note {
  title: string;
  text: string;
  at: string;
}
/** Private: encrypted with the member's passcode. */
export const notes = getStore<Note>('learn', 'notes');

/** An empty note is removed instead of kept. */
export async function saveNote(ref: ItemRef, title: string, text: string): Promise<void> {
  if (text.trim()) await notes.put(ref, { title, text, at: new Date().toISOString() });
  else await notes.delete(ref);
}

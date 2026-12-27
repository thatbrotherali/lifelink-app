/**
 * The ticks on a list. Until the member keeps a list they are in memory only and gone when LifeLink closes. A kept list is
 * encrypted with the passcode. Nothing here is ever used for "I feel unsafe".
 */
import { useSyncExternalStore } from 'react';
import { getStore, useStore } from '@/core';
import type { LifeEvent } from './events';

export interface List { done: string[]; at: string }
export const lists = getStore<List>('services', 'lists');

let memory: Partial<Record<LifeEvent['id'], string[]>> = {};
const listeners = new Set<() => void>();
const set = (next: typeof memory) => {
  memory = next;
  for (const l of [...listeners]) l();
};
const remember = (id: LifeEvent['id'], done: string[]) => set({ ...memory, [id]: done });
export const forgetTicks = (): void => set({});
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

export interface Ticks { done: string[]; kept: boolean; toggle(step: string): Promise<void>; keep(): Promise<void>; remove(): Promise<void> }
export function useTicks({ id, secret }: LifeEvent): Ticks {
  const here = useSyncExternalStore(subscribe, () => memory)[id] ?? [];
  const saved = useStore(lists).entries.find((e) => e.key === id)?.value;
  const done = [...new Set([...(saved?.done ?? []), ...here])];
  const save = async (next: string[]) => {
    if (secret) throw new Error('This list is never kept');
    await lists.put(id, { done: next, at: new Date().toISOString() });
    remember(id, []);
  };
  return {
    done, kept: !!saved,
    async toggle(step) {
      if (secret) return;
      const next = done.includes(step) ? done.filter((x) => x !== step) : [...done, step];
      if (saved) await save(next);
      else remember(id, next);
    },
    /** Reads what is stored first: the space may have been opened a moment ago, for this. */
    async keep() { await save([...new Set([...((await lists.get(id))?.done ?? []), ...here])]); },
    async remove() {
      await lists.delete(id);
      remember(id, done);
    },
  };
}

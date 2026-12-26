/** The people on Home. The messaging module provides them; the shell draws them. Neither knows the other. */
import { useSyncExternalStore } from 'react';
import type { AvatarColour } from './session';

export interface CirclePerson {
  id: string;
  name: string;
  colour: AvatarColour;
  /** The page about them. */
  to: string;
  group?: boolean;
  unread?: number;
  /** Made up, to show how it works. */
  demo?: true;
}
export type Circle =
  | { status: 'none' }
  /** There is an account, but its people are in the private space. */
  | { status: 'locked' }
  | { status: 'open'; people: CirclePerson[] };

let current: Circle = { status: 'none' };
const listeners = new Set<() => void>();
export const circle = {
  get: (): Circle => current,
  /** Most important first. Home shows six. */
  set(next: Circle): void {
    current = next;
    for (const l of [...listeners]) l();
  },
  subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};
export const useCircle = (): Circle => useSyncExternalStore(circle.subscribe, circle.get);

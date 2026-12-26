import { useStore } from '@/core';
import { start, type StartState } from '../state';

/** `state` is undefined when the member has not begun, or has deleted everything. */
export function useStart(): { ready: boolean; state?: StartState } {
  const { status, entries } = useStore(start);
  return { ready: status !== 'loading', state: entries[0]?.value };
}

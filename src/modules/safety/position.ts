/** The best position known right now. Measured only while an SOS page asks for it, and kept in memory. */
import { useEffect, useState, useSyncExternalStore } from 'react';
import { platform, type Position, type PositionResult } from '@/platform';
import { better } from './message';

/** Older than this and it says more about where the member was than where they are. */
const MAX_AGE = 10 * 60_000;
type Problem = Extract<PositionResult, { ok: false }>['reason'];
export interface PositionState {
  position?: Position;
  /** Why there is none yet. A later reading clears it. */
  problem?: Problem;
}
let state: PositionState = {};
let users = 0;
let stop: (() => void) | undefined;
const listeners = new Set<() => void>();
const set = (next: PositionState) => {
  state = next;
  for (const l of [...listeners]) l();
};
const fresh = (p?: Position) => (p && Date.now() - Date.parse(p.at) < MAX_AGE ? p : undefined);

function use(): () => void {
  if (users++ === 0) {
    set({ position: fresh(state.position) });
    stop = platform.geolocation.watch(
      (r) => (r.ok ? set({ position: better(fresh(state.position), r.position) }) : set({ ...state, problem: r.reason })),
      { maxAgeMs: MAX_AGE },
    );
  }
  return () => {
    if (--users === 0) stop?.();
  };
}
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

/** `ask`: may show the device's permission question. Otherwise measures only if it was allowed before. */
export function usePosition({ on, ask }: { on: boolean; ask: boolean }): PositionState {
  const [allowed, setAllowed] = useState(ask);
  useEffect(() => {
    if (on && !ask) void platform.geolocation.getPermission().then((p) => setAllowed(p === 'granted'));
  }, [on, ask]);
  useEffect(() => (on && (ask || allowed) ? use() : undefined), [on, ask, allowed]);
  return useSyncExternalStore(subscribe, () => state);
}
/** For use inside a tap, where there is no time to wait. */
export const positionNow = (): Position | undefined => fresh(state.position);

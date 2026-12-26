/** Drives a game's rules with the real clock: when things are due, when they became visible, and breaks. */
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { Rules, Timed } from '../types';

/** An answer made just before the deadline may be delivered a moment after it. The rules judge it by its own time. */
const DELIVERY_MS = 30;
/** A timer this late means that the device slept or froze. */
const SLEPT_MS = 1000;

export interface Round<S> {
  state: S;
  send: (change: (state: S) => S) => void;
  resume: () => void;
}

export function useRound<S extends Timed>(
  begin: () => S,
  rules: Rules<S>,
  options: {
    /** Relaxed runs have no clock, so a break changes nothing. */
    timed: boolean;
    /** Instead of the screen: presents the new thing and says when it is noticed. undefined: it could not. */
    present?: (state: S) => number | undefined;
  },
): Round<S> {
  const [state, setState] = useState(begin);
  const latest = useRef(state);
  const { timed, present } = options;

  const send = useCallback((change: (s: S) => S) => {
    const next = change(latest.current);
    if (next === latest.current) return;
    latest.current = next;
    setState(next);
  }, []);
  const pause = useCallback(
    () => send((s) => (s.phase === 'over' || s.phase === 'paused' ? s : rules.pause(s))),
    [send, rules],
  );

  // Before the browser paints, so that the frame asked for below is the one that shows the change.
  useLayoutEffect(() => {
    if (state.showing) {
      if (present) {
        const at = present(state);
        if (at === undefined) pause();
        else send((s) => rules.shown(s, at));
        return;
      }
      const frame = requestAnimationFrame((at) => send((s) => rules.shown(s, at)));
      return () => cancelAnimationFrame(frame);
    }
    if (state.due === null) return;
    const due = state.due + (state.answering ? DELIVERY_MS : 0);
    const timer = setTimeout(() => {
      const at = performance.now();
      if (timed && at - due > SLEPT_MS) pause();
      else send((s) => rules.tick(s, at));
    }, Math.max(0, due - performance.now()));
    return () => clearTimeout(timer);
  }, [state, rules, present, timed, send, pause]);

  useEffect(() => {
    if (!timed) return;
    const hidden = () => document.hidden && pause();
    document.addEventListener('visibilitychange', hidden);
    window.addEventListener('blur', pause);
    return () => {
      document.removeEventListener('visibilitychange', hidden);
      window.removeEventListener('blur', pause);
    };
  }, [timed, pause]);

  const resume = useCallback(() => send((s) => (s.phase === 'paused' ? rules.resume(s, performance.now()) : s)), [send, rules]);
  return { state, send, resume };
}

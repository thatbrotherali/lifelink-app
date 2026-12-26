import { useCallback, useEffect, useRef, useState } from 'react';

export type SaveState = 'idle' | 'saving' | 'saved' | 'failed';
const PAUSE = 500;

/**
 * Saves shortly after the last change, and at once when the member leaves the page or the app.
 * Returns `changed`, to be called after every change, and `drop`, for when the work is deleted.
 */
export function useAutosave(save: () => Promise<void>): { state: SaveState; changed: () => void; drop: () => Promise<unknown> } {
  const [state, setState] = useState<SaveState>('idle');
  const latest = useRef(save);
  useEffect(() => { latest.current = save; });
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const live = useRef(true);
  /** One at a time, so that an older version can never land after a newer one. */
  const queue = useRef<Promise<unknown>>(Promise.resolve());

  const flush = useCallback(() => {
    if (timer.current === undefined) return;
    clearTimeout(timer.current);
    timer.current = undefined;
    const run = latest.current;
    queue.current = queue.current.then(run).then(
      () => live.current && setState((s) => (s === 'saving' && timer.current === undefined ? 'saved' : s)),
      () => live.current && setState('failed'),
    );
  }, []);
  const changed = useCallback(() => {
    clearTimeout(timer.current);
    timer.current = setTimeout(flush, PAUSE);
    setState('saving');
  }, [flush]);
  const drop = useCallback(() => {
    clearTimeout(timer.current);
    timer.current = undefined;
    return queue.current; // A save that is already running must not bring the work back.
  }, []);
  useEffect(() => {
    live.current = true;
    const hidden = () => document.visibilityState === 'hidden' && flush();
    document.addEventListener('visibilitychange', hidden);
    return () => {
      live.current = false;
      document.removeEventListener('visibilitychange', hidden);
      flush();
    };
  }, [flush]);
  return { state, changed, drop };
}

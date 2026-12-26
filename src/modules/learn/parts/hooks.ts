import { useCallback, useEffect, useState } from 'react';
import { useStore, useT } from '@/core';
import { useToast } from '@/ui';
import { progress, type Progress } from '../progress';
import { currentNotices } from '../search';
import type { ItemRef, Notice } from '../types';

/** undefined while loading. `load` must stay the same between renders (useCallback or a constant). */
export function useLoaded<T>(load: () => Promise<T>): T | undefined {
  const [state, setState] = useState<{ load: () => Promise<T>; value?: T; error?: unknown }>({ load });
  useEffect(() => {
    let current = true;
    load().then(
      (value) => current && setState({ load, value }),
      (error: unknown) => current && setState({ load, error: error ?? new Error('Could not load') }),
    );
    return () => {
      current = false;
    };
  }, [load]);
  if (state.error) throw state.error; // Shown by the module's error page, with "Try again".
  return state.load === load ? state.value : undefined;
}

export function useProgressOf(ref: ItemRef): { ready: boolean; progress?: Progress } {
  const { status, entries } = useStore(progress);
  return { ready: status !== 'loading', progress: entries.find((e) => e.key === ref)?.value };
}

/** Runs something that saves, and says so if it fails. Resolves true when it worked. */
export function useSaving(): (work: Promise<unknown>) => Promise<boolean> {
  const t = useT();
  const toast = useToast();
  return useCallback(
    async (work) => {
      try {
        await work;
        return true;
      } catch {
        toast(t('learn.item.failed'));
        return false;
      }
    },
    [t, toast],
  );
}

const MINUTE = 60_000;
/** Only notices that still apply. One that ends while the page is open disappears within a minute. */
export function useNotices(notices: Notice[]): Notice[] {
  const [now, setNow] = useState(() => new Date());
  const active = currentNotices(notices, now);
  const waiting = active.length > 0;
  useEffect(() => {
    if (!waiting) return;
    const timer = setInterval(() => setNow(new Date()), MINUTE);
    return () => clearInterval(timer);
  }, [waiting]);
  return active;
}

import { useCallback, useEffect, useRef, useState } from 'react';
import { useT } from '@/core/react';
import type { Store } from '@/core/storage';
import { Button } from './components';
import { useToast } from './Toast';

/** What was typed and not finished. `base` says which version of a thing it changes. */
export interface Draft<T> { value: T; at: string; base?: string }
export interface DraftOf<T> {
  /** False until it is known whether there is a draft. Show the form only then. */
  ready: boolean;
  value: T;
  /** Changes some fields, and saves by itself shortly afterwards. */
  change: (part: Partial<T>) => void;
  /** There was a draft when the form opened. Then the note belongs at the top, otherwise below the button. */
  returned: boolean;
  state: 'none' | 'back' | 'saving' | 'saved' | 'failed';
  /** Forgets it and starts again. */
  discard: () => Promise<void>;
  /** Forgets it because the form is finished. */
  finish: () => Promise<void>;
}
const PAUSE = 400;

/**
 * Keeps what a member types in a form: shortly after each change, and when they leave the page or the app.
 * Coming back continues. An empty form leaves nothing behind.
 */
export function useDraft<T extends object>(store: Store<Draft<T>>, key: string, start: T, base?: string): DraftOf<T> {
  const [form, setForm] = useState<{ value: T; state: DraftOf<T>['state'] }>();
  const [returned, setReturned] = useState(false);
  const first = useRef(start);
  const latest = useRef(start);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const live = useRef(true);
  /** One at a time, so that an older version can never land after a newer one. */
  const queue = useRef<Promise<unknown>>(Promise.resolve());

  const flush = useCallback(() => {
    if (timer.current === undefined) return;
    clearTimeout(timer.current);
    timer.current = undefined;
    const value = latest.current;
    const empty = JSON.stringify(value) === JSON.stringify(first.current);
    const settle = (state: DraftOf<T>['state']) => live.current && setForm((f) => (f?.state === 'saving' && timer.current === undefined ? { ...f, state } : f));
    queue.current = queue.current
      .then(() => (empty ? store.delete(key) : store.put(key, { value, at: new Date().toISOString(), ...(base && { base }) })))
      .then(() => settle(empty ? 'none' : 'saved'), () => settle('failed'));
  }, [store, key, base]);

  useEffect(() => {
    live.current = true;
    let current = true;
    const show = (kept?: Draft<T>) => {
      if (!current) return;
      const good = kept && kept.base === base;
      // Fields that did not exist when the draft was kept get their usual start.
      if (good) latest.current = { ...first.current, ...kept.value };
      setReturned(!!good);
      setForm({ value: latest.current, state: good ? 'back' : 'none' });
    };
    store.get(key).then(show, () => show());
    const hidden = () => document.visibilityState === 'hidden' && flush();
    document.addEventListener('visibilitychange', hidden);
    return () => {
      current = false;
      live.current = false;
      document.removeEventListener('visibilitychange', hidden);
      flush();
    };
  }, [store, key, base, flush]);

  const change = useCallback((part: Partial<T>) => {
    latest.current = { ...latest.current, ...part };
    clearTimeout(timer.current);
    timer.current = setTimeout(flush, PAUSE);
    setForm({ value: latest.current, state: 'saving' });
  }, [flush]);
  const finish = useCallback(async () => {
    clearTimeout(timer.current);
    timer.current = undefined;
    await queue.current; // A save that is already running must not bring it back.
    await store.delete(key);
  }, [store, key]);
  const discard = useCallback(async () => {
    await finish();
    latest.current = first.current;
    if (live.current) setForm({ value: first.current, state: 'none' });
  }, [finish]);
  return { ready: form !== undefined, value: form?.value ?? start, change, returned, state: form?.state ?? 'none', discard, finish };
}

/** Says that nothing is lost, and lets the member start again. Always takes its place, so that nothing jumps. */
export function DraftNote({ draft, onDiscard }: { draft: Pick<DraftOf<object>, 'state' | 'discard'>; onDiscard?: () => void }) {
  const t = useT();
  const toast = useToast();
  const { state } = draft;
  const discard = () => void draft.discard().then(() => { onDiscard?.(); toast(t('draft.discarded')); }, () => toast(t('draft.failed')));
  return (
    <div className="ll-draft">
      <p role="status">{state !== 'none' && t(`draft.${state}`)}</p>
      {(state === 'back' || state === 'saved' || state === 'saving') && <Button variant="quiet" onClick={discard}>{t('draft.discard')}</Button>}
    </div>
  );
}

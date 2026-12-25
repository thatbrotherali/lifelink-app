import { LOCAL_PREFIX } from './settings';

const KEY = `${LOCAL_PREFIX}activity`;
const CHECK_EVERY = 5_000;
const WRITE_EVERY = 5_000;

let last = Date.now();
let written = 0;

/** Counts as the member being present. Call it from long hands-off activity, such as a voice call. */
export function noteActivity(): void {
  last = Date.now();
  if (last - written < WRITE_EVERY) return;
  written = last;
  try {
    localStorage.setItem(KEY, String(last)); // Shared, so a tab left open does not lock a tab in use.
  } catch {
    /* blocked storage: this tab still tracks its own activity */
  }
}

/** Calls `lock` once the member has been away for `minutes()`. Returns a function that stops it. */
export function startIdleLock(minutes: () => number, lock: () => void): () => void {
  const check = () => {
    let shared = 0;
    try {
      shared = Number(localStorage.getItem(KEY)) || 0;
    } catch {
      /* as above */
    }
    if (Date.now() - Math.max(last, shared) >= minutes() * 60_000) lock();
  };
  // Check before counting the event: a phone woken after an hour must lock, not stay open.
  const active = () => {
    check();
    noteActivity();
  };
  const visible = () => {
    if (document.visibilityState === 'visible') check();
  };
  noteActivity();
  const timer = setInterval(check, CHECK_EVERY);
  const events = ['pointerdown', 'keydown', 'wheel', 'touchstart'] as const;
  for (const e of events) window.addEventListener(e, active, { passive: true, capture: true });
  document.addEventListener('visibilitychange', visible);
  return () => {
    clearInterval(timer);
    for (const e of events) window.removeEventListener(e, active, { capture: true });
    document.removeEventListener('visibilitychange', visible);
  };
}

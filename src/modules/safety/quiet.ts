/** Quiet mode, kept through a reload. It ends by itself, so that calls are not missed for days. */
import { alerts, getStore } from '@/core';

export const QUIET_HOURS = 12;
const prefs = getStore<string>('safety', 'prefs');
/** Also kept where saving is immediate: the app may be closed the instant after quiet mode is switched on. */
const AT_ONCE = 'lifelink:quietUntil';
const atOnce = (work: (area: Storage) => string | null | void) => {
  try {
    return work(localStorage);
  } catch {
    return undefined; // Storage is blocked. The store below still has it.
  }
};
let timer: ReturnType<typeof setTimeout> | undefined;

function until(end: number): void {
  clearTimeout(timer);
  const left = end - Date.now();
  alerts.setQuiet(left > 0);
  if (left > 0) timer = setTimeout(() => void setQuiet(false), left);
}
export async function loadQuiet(): Promise<void> {
  const soonest = atOnce((area) => area.getItem(AT_ONCE));
  if (soonest) return until(Date.parse(soonest));
  const end = await prefs.get('quietUntil');
  if (end) until(Date.parse(end));
}
/** Takes effect at once, whether or not it can be saved. */
export async function setQuiet(on: boolean): Promise<void> {
  const end = on ? Date.now() + QUIET_HOURS * 3_600_000 : 0;
  until(end);
  // Switching off is remembered too, so that a slow save cannot bring quiet mode back.
  atOnce((area) => area.setItem(AT_ONCE, new Date(end).toISOString()));
  await (on ? prefs.put('quietUntil', new Date(end).toISOString()) : prefs.delete('quietUntil')).catch(() => undefined);
}

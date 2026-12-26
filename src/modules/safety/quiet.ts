/** Quiet mode, kept through a reload. It ends by itself, so that calls are not missed for days. */
import { alerts, getStore } from '@/core';

export const QUIET_HOURS = 12;
const prefs = getStore<string>('safety', 'prefs');
let timer: ReturnType<typeof setTimeout> | undefined;

function until(end: number): void {
  clearTimeout(timer);
  const left = end - Date.now();
  alerts.setQuiet(left > 0);
  if (left > 0) timer = setTimeout(() => void setQuiet(false), left);
}
export async function loadQuiet(): Promise<void> {
  const end = await prefs.get('quietUntil');
  if (end) until(Date.parse(end));
}
/** Takes effect at once, whether or not it can be saved. */
export async function setQuiet(on: boolean): Promise<void> {
  const end = on ? Date.now() + QUIET_HOURS * 3_600_000 : 0;
  until(end);
  await (on ? prefs.put('quietUntil', new Date(end).toISOString()) : prefs.delete('quietUntil')).catch(() => undefined);
}

/** Own results, on this device only. No streaks, no comparison with anyone else. */
import { getStore } from '@/core';
import { dayOf } from './random';
import type { Ending, GameId, Mode, Run, Way } from './types';

export const runs = getStore<Run>('learn', 'games');

/** How the member last played, so that the choice is there next time. */
export interface GamePrefs {
  /** Off until switched on. */
  sound?: boolean;
  choices?: Partial<Record<GameId, { mode: Mode; way: Way }>>;
}
export const gamePrefs = getStore<GamePrefs>('learn', 'gamePrefs');
const PREFS_KEY = 'games';
export const loadPrefs = async (): Promise<GamePrefs> => (await gamePrefs.get(PREFS_KEY)) ?? {};
export async function savePrefs(change: Partial<GamePrefs>): Promise<void> {
  const old = await loadPrefs();
  await gamePrefs.put(PREFS_KEY, { ...old, ...change, choices: { ...old.choices, ...change.choices } });
}

/** Whether `a` beats `b`, by the owner's rules. Relaxed runs have no times, so only right answers count. */
export function isBetter(a: Run, b: Run): boolean {
  if (a.correct !== b.correct) return a.correct > b.correct;
  return a.averageMs !== undefined && b.averageMs !== undefined && a.averageMs < b.averageMs;
}

/** Runs are only compared with the same game, mode and way of playing. */
export const sameKind = (a: Run, b: Run) => a.game === b.game && a.mode === b.mode && a.way === b.way;

export function bestOf(all: Run[]): Run | undefined {
  return all.filter((r) => !r.interrupted).reduce<Run | undefined>((best, r) => (!best || isBetter(r, best) ? r : best), undefined);
}

/** The run that counts for a day's puzzle: the first complete one. */
export const dailyOf = (all: Run[], game: GameId, day = dayOf(new Date())): Run | undefined =>
  all.find((r) => r.game === game && r.mode === 'daily' && r.day === day && !r.interrupted);

/**
 * What happens to a finished run. first, best and kept are saved. interrupted is saved too, marked, and never
 * counts. The rest are shown once and forgotten.
 */
export type Verdict = 'first' | 'best' | 'kept' | 'interrupted' | 'practice' | 'stopped' | 'none-right' | 'repeat';

export function judge(run: Run, ending: Ending, earlier: Run[]): Verdict {
  if (run.mode === 'practice') return 'practice';
  if (ending === 'stopped') return 'stopped';
  if (run.correct === 0 || (run.game === 'focus' && run.way !== 'relaxed' && run.averageMs === undefined)) return 'none-right';
  if (run.day && dailyOf(earlier, run.game, run.day)) return 'repeat';
  if (run.interrupted) return 'interrupted';
  const best = bestOf(earlier.filter((r) => sameKind(r, run)));
  return !best ? 'first' : isBetter(run, best) ? 'best' : 'kept';
}

export async function finishRun(run: Run, ending: Ending): Promise<Verdict> {
  const verdict = judge(run, ending, (await runs.list()).map((e) => e.value));
  if (['first', 'best', 'kept', 'interrupted'].includes(verdict)) await runs.put(`${run.at}-${crypto.randomUUID()}`, run);
  return verdict;
}

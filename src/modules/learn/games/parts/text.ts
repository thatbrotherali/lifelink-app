import { formatNumber, type Translate } from '@/core';
import { puzzleNumber } from '../random';
import type { Run } from '../types';

export const seconds = (t: Translate, ms: number) =>
  t('learn.games.seconds', { n: formatNumber(ms / 1000, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) });

/** The result in a few words, such as "9 of 10" or "Level 7". */
export function scoreText(t: Translate, run: Run): string {
  if (run.mode === 'endless') {
    return run.game === 'memory' ? t('learn.games.score.level', { n: run.correct + 1 }) : t('learn.games.score.right', { n: run.correct });
  }
  return t('learn.games.score.of', { n: run.correct, total: run.questions });
}

/** "Daily puzzle 60", "Endless, relaxed". */
export function kindText(t: Translate, run: Run): string {
  const mode = run.day ? t('learn.games.puzzle', { n: puzzleNumber(run.day) }) : t(`learn.games.mode.${run.mode}`);
  return run.way === 'timed' ? mode : t(`learn.games.kind.${run.way}`, { mode });
}

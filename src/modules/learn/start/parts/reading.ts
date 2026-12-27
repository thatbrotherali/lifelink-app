import { formatNumber, useT, type Translate } from '@/core';
import type { Question } from '../types';
import { spoken } from './spoken';

/** What is read, in short parts: some voices stop in the middle of a long text. */
export function useSpokenParts(): (q: Question, options: string[]) => string[] {
  const t = useT();
  return (q, options) => [
    ...(q.passage ? (q.passage.match(/[^.!?\n]+[.!?]*/g) ?? [q.passage]) : []),
    ...(q.figure ? [q.figure.caption, ...figureParts(q.figure, t)] : []),
    q.prompt,
    ...options.map((text, i) => t('learn.place.listen.option', { number: i + 1, text })),
  ].map(spoken).filter(Boolean);
}
function figureParts(f: NonNullable<Question['figure']>, t: Translate): string[] {
  if (f.kind === 'fraction') return [t('learn.place.fraction', { shaded: f.shaded, parts: f.parts })];
  if (f.kind === 'bars') return f.bars.map((b) => `${b.label}: ${formatNumber(b.value)}.`);
  // Each cell is turned into words by itself, so that a lone "?" is not taken for the end of a sentence.
  return f.rows.map((row) => row.map((cell, i) => {
    const value = cell ? spoken(cell) : t('learn.place.table.empty');
    const head = f.head[i] || (i === 0 ? t('learn.place.table.row') : '');
    return head ? `${head}: ${value}` : value;
  }).join('. '));
}

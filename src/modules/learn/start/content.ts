/** Loads the questions and lessons only when they are needed, and copes with files that are missing or incomplete. */
import { shuffled, seeded } from '../games/random';
import type { ItemRef } from '../types';
import { BANDS, SUBJECTS, type Band, type Learner, type Paths, type Question, type Subject } from './types';

const files = import.meta.glob<unknown>('./questions/*.json', { import: 'default' });

/** A question the app can show. Anything else is left out: one bad entry must not stop a member. */
export function usable(q: unknown): q is Question {
  const x = q as Partial<Question> | null;
  return Boolean(
    x && typeof x.id === 'string' && typeof x.prompt === 'string' && typeof x.why === 'string' &&
      SUBJECTS.includes(x.subject as Subject) && BANDS.includes(x.band as Band) &&
      Array.isArray(x.options) && x.options.length >= 2 && x.options.every((o) => typeof o?.text === 'string') && x.options.filter((o) => o.right).length === 1,
  );
}

/** Throws only when no question at all could be loaded. */
export async function loadQuestions(): Promise<Question[]> {
  const loaded = await Promise.allSettled(Object.values(files).map((load) => load()));
  const all = loaded.flatMap((r) => (r.status === 'fulfilled' && Array.isArray(r.value) ? r.value.filter(usable) : []));
  if (all.length === 0) throw new Error('No questions could be loaded');
  return all;
}

/** The same questions in an order of the member's own, so that equal questions are not always taken in the same order. */
export const poolFor = (questions: readonly Question[], seed: string): Question[] => shuffled(questions, seeded(`${seed}-pool`));

/** Positions of the options, mixed, and always the same for this attempt. */
export const optionOrder = (q: Question, seed: string): number[] => shuffled(q.options.map((_, i) => i), seeded(`${seed}-${q.id}`));

export const loadPaths = async (): Promise<Paths> => (await import('./paths.json')).default as Paths;

export const refOf = (id: string): ItemRef => (id.startsWith('course:') ? `carried:${id.slice(7)}` : `link:${id}`);

/**
 * Lessons for a starting point, best first. When there are none for exactly this band, the nearest band that has some is
 * used, the easier one first. Never lessons for adults in the place of lessons for young people.
 */
export function lessonsFor<T extends { ref: ItemRef }>(paths: Paths, items: readonly T[], subject: Subject, band: Band, learner: Learner): T[] {
  const near = [...BANDS].sort((a, b) => Math.abs(a - band) - Math.abs(b - band) || a - b);
  for (const b of near) {
    const ids = paths[subject]?.[`${b}`]?.[learner] ?? [];
    const found = ids.flatMap((id) => items.find((i) => i.ref === refOf(id)) ?? []);
    if (found.length > 0) return found.slice(0, 3);
  }
  return [];
}

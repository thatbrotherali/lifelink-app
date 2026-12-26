/** What the member saved, started and finished. No streaks, points or comparisons, on purpose. */
import { getStore } from '@/core';
import type { ItemRef } from './types';

export interface Progress {
  /** Kept here so that lists still make sense if an item leaves the catalogue. */
  title: string;
  savedAt?: string;
  startedAt?: string;
  finishedAt?: string;
  /** Last time it was opened. */
  lastAt?: string;
  /** Courses inside LifeLink: finished lessons, how many there are, and where to continue. */
  lessonsDone?: string[];
  lessonsTotal?: number;
  lesson?: string;
  step?: number;
  /** Files: the page, and the paragraph at the top of the screen. */
  page?: number;
  pagesTotal?: number;
  block?: number;
}

export const progress = getStore<Progress>('learn', 'progress');

const waiting = new Map<string, Promise<unknown>>();
/** Reads, changes and writes one record. Changes to the same record wait for each other. */
export function update(ref: ItemRef, title: string, change: (p: Progress) => Progress): Promise<void> {
  const run = async () => progress.put(ref, change({ title, ...(await progress.get(ref)) }));
  const next = (waiting.get(ref) ?? Promise.resolve()).then(run, run);
  waiting.set(ref, next.catch(() => undefined));
  return next;
}

const now = () => new Date().toISOString();

export const save = (ref: ItemRef, title: string) => update(ref, title, (p) => ({ ...p, savedAt: now() }));

/** Outside items: called when the member opens the provider's website. */
export const markOpened = (ref: ItemRef, title: string) =>
  update(ref, title, (p) => ({ ...p, startedAt: p.startedAt ?? now(), lastAt: now() }));

export const setFinished = (ref: ItemRef, title: string, finished: boolean) =>
  update(ref, title, ({ finishedAt: _old, ...p }) =>
    finished ? { ...p, startedAt: p.startedAt ?? now(), finishedAt: now() } : p,
  );

export const remove = (ref: ItemRef) => progress.delete(ref);

export const openStep = (ref: ItemRef, title: string, lesson: string, step: number, lessonsTotal: number) =>
  update(ref, title, (p) => ({ ...p, startedAt: p.startedAt ?? now(), lastAt: now(), lesson, step, lessonsTotal }));

/** `all` lists every lesson id, so that a course that later gains a lesson is judged correctly. */
export const finishLesson = (ref: ItemRef, title: string, lesson: string, all: string[]) =>
  update(ref, title, (p) => {
    const lessonsDone = all.filter((id) => id === lesson || p.lessonsDone?.includes(id));
    const next = all.find((id) => !lessonsDone.includes(id));
    return {
      ...p,
      startedAt: p.startedAt ?? now(),
      lastAt: now(),
      lessonsDone,
      lessonsTotal: all.length,
      lesson: next,
      step: 0,
      finishedAt: next ? undefined : (p.finishedAt ?? now()),
    };
  });

export const openPage = (ref: ItemRef, title: string, page: number, pagesTotal: number, block: number) =>
  update(ref, title, (p) => ({ ...p, startedAt: p.startedAt ?? now(), lastAt: now(), page, pagesTotal, block }));

export type Status = 'finished' | 'started' | 'saved';
export const statusOf = (p: Progress | undefined): Status | undefined =>
  p?.finishedAt ? 'finished' : p?.startedAt ? 'started' : p?.savedAt ? 'saved' : undefined;

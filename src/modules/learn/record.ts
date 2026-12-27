import { t, type RecordFact } from '@/core';
import { findCourse } from './courses';
import { progress, statusOf } from './progress';
import { pathOf } from './paths';
import { start, startingPoints } from './start/state';
import type { ItemRef } from './types';

/** What is known here about learning, for the member's own record. */
export async function record(): Promise<RecordFact[]> {
  const [state, items] = [await start.get('mine'), await progress.list()];
  const points = state ? startingPoints(state) : [];
  const facts: RecordFact[] = points.map((p) => ({ area: 'learning', kind: 'now', title: t(`learn.place.subject.${p.subject}`), detail: t(`learn.place.at.${p.subject}.${p.use}`), to: '/learn/start/results' }));
  if (!points.length) facts.push({ area: 'learning', kind: 'next', title: t('learn.place.name'), detail: t('learn.place.detail'), to: '/learn/start' });
  for (const { key, value: p } of items) {
    const status = statusOf(p);
    const to = pathOf(key as ItemRef);
    if (status === 'finished') facts.push({ area: 'learning', kind: 'done', title: p.title, at: p.finishedAt, to });
    else if (status === 'started') {
      facts.push({ area: 'learning', kind: 'next', title: p.title, detail: t('learn.record.goOn'), at: p.lastAt, to });
      // Finished lessons of a course that is still going on. Not "done": a CV must not name a course that is half finished.
      const course = key.startsWith('carried:') ? findCourse(key.slice(8)) : undefined;
      const lessons = course?.lessons.filter((l) => p.lessonsDone?.includes(l.id)) ?? [];
      if (lessons.length) facts.push({ area: 'learning', kind: 'now', title: p.title, detail: t('learn.record.lessons', { titles: lessons.map((l) => l.title).join(', ') }), to });
    }
  }
  return facts;
}

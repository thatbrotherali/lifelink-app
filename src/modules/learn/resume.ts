import { formatDate, t, type Resume } from '@/core';
import { pathOf } from './paths';
import { progress } from './progress';
import { start, unfinished } from './start/state';
import type { ItemRef } from './types';

/** What is open and not finished. For the starting point only that there is something to continue: never a level or a subject. */
export async function resume(): Promise<Resume[]> {
  const [state, all] = await Promise.all([start.list(), progress.list()]);
  const latest = all.filter((e) => e.value.startedAt && !e.value.finishedAt).sort((a, b) => (b.value.lastAt ?? '').localeCompare(a.value.lastAt ?? ''))[0];
  const list: Resume[] = [];
  const s = state[0]?.value;
  if (s && unfinished(s)) list.push({ title: t('learn.place.name'), detail: t('learn.place.continue'), to: '/learn/start', why: 'unfinished', at: s.sessions.at(-1)?.startedAt });
  if (latest) {
    const v = latest.value;
    const detail = v.lessonsTotal ? t('learn.start.lessons', { done: v.lessonsDone?.length ?? 0, total: v.lessonsTotal })
      : v.pagesTotal ? t('learn.home.page', { page: (v.page ?? 0) + 1, total: v.pagesTotal })
        : t('learn.status.startedOutside', { date: formatDate(v.startedAt!) });
    list.push({ title: v.title, detail, to: pathOf(latest.key as ItemRef), why: 'unfinished', at: v.lastAt });
  }
  return list;
}

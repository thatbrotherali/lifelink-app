import { BookOpen } from 'lucide-react';
import { formatDate, useStore, useT } from '@/core';
import { ListRow } from '@/ui';
import { pathOf } from '../paths';
import { progress } from '../progress';
import { StartRow } from '../start/parts/StartRow';
import type { ItemRef } from '../types';

export default function HomeRow() {
  return <><LastOpened /><StartRow /></>;
}

/** The thing the member last had open and has not finished. Nothing at all when there is none. */
function LastOpened() {
  const t = useT();
  const latest = useStore(progress).entries
    .filter((e) => e.value.startedAt && !e.value.finishedAt)
    .sort((a, b) => (b.value.lastAt ?? '').localeCompare(a.value.lastAt ?? ''))[0];
  if (!latest) return null;
  const { value } = latest;
  const detail = value.lessonsTotal
    ? t('learn.start.lessons', { done: value.lessonsDone?.length ?? 0, total: value.lessonsTotal })
    : value.pagesTotal
      ? t('learn.home.page', { page: (value.page ?? 0) + 1, total: value.pagesTotal })
      : t('learn.status.startedOutside', { date: formatDate(value.startedAt!) });
  return <ListRow icon={BookOpen} tint="learn" title={value.title} detail={detail} to={pathOf(latest.key as ItemRef)} />;
}

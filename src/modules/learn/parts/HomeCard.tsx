import { formatDate, useStore, useT } from '@/core';
import { ButtonLink, Card, ProgressRing } from '@/ui';
import { pathOf } from '../paths';
import { progress, type Progress } from '../progress';
import type { ItemRef } from '../types';
import '../learn.css';

/** The thing the member last had open and has not finished. Nothing at all when there is none. */
export default function HomeCard() {
  const t = useT();
  const { entries } = useStore(progress);
  const latest = entries
    .filter((e) => e.value.startedAt && !e.value.finishedAt)
    .sort((a, b) => (b.value.lastAt ?? '').localeCompare(a.value.lastAt ?? ''))[0];
  if (!latest) return null;
  const { value } = latest;
  return (
    <Card title={t('learn.home.title')}>
      <div className="learn-continue">
        <Ring value={value} />
        <div className="learn-continue__text">
          <strong>{value.title}</strong>
          <span className="ll-muted">
            {value.lessonsTotal
              ? t('learn.start.lessons', { done: value.lessonsDone?.length ?? 0, total: value.lessonsTotal })
              : value.pagesTotal
                ? t('learn.home.page', { page: (value.page ?? 0) + 1, total: value.pagesTotal })
                : t('learn.status.startedOutside', { date: formatDate(value.startedAt!) })}
          </span>
        </div>
      </div>
      <ButtonLink to={pathOf(latest.key as ItemRef)}>{t('learn.start.continue')}</ButtonLink>
    </Card>
  );
}

/** Only where LifeLink really knows: its own lessons. */
function Ring({ value }: { value: Progress }) {
  const t = useT();
  if (!value.lessonsTotal) return null;
  return <ProgressRing value={value.lessonsDone?.length ?? 0} max={value.lessonsTotal} size={52} label={t('learn.course.progress')} />;
}

import { BookMarked, NotebookPen } from 'lucide-react';
import { formatDate, useStore, useT, type StoreEntry } from '@/core';
import { ButtonLink, EmptyState, ListRow, PageHeader, Tag } from '@/ui';
import { pathOf } from '../paths';
import { progress, statusOf, type Progress, type Status } from '../progress';
import type { ItemRef } from '../types';
import '../learn.css';

const newest = (a: StoreEntry<Progress>, b: StoreEntry<Progress>) => when(b.value).localeCompare(when(a.value));
const when = (p: Progress) => p.finishedAt ?? p.lastAt ?? p.savedAt ?? '';

export default function MinePage() {
  const t = useT();
  const { status, entries } = useStore(progress);
  const groups: Status[] = ['started', 'saved', 'finished'];
  return (
    <>
      <PageHeader
        title={t('learn.mine')}
        intro={t('learn.mine.intro')}
        back={{ to: '/learn', label: t('learn.back') }}
        actions={<ButtonLink icon={NotebookPen} to="/learn/notes">{t('learn.notes')}</ButtonLink>}
      />
      {status === 'ready' && entries.length === 0 && (
        <EmptyState icon={BookMarked} title={t('learn.mine.empty')} action={<ButtonLink to="/learn/find">{t('learn.mine.find')}</ButtonLink>}>
          <p>{t('learn.mine.emptyDetail')}</p>
        </EmptyState>
      )}
      <div className="learn-mine">
        {groups.map((g) => {
          const rows = entries.filter((e) => statusOf(e.value) === g).sort(newest);
          return rows.length === 0 ? null : (
            <section key={g} aria-labelledby={`learn-mine-${g}`}>
              <h2 id={`learn-mine-${g}`}>{t(`learn.mine.${g}`)}</h2>
              <ul className="ll-list ll-card ll-card--flush">
                {rows.map(({ key, value }) => <Row key={key} item={key as ItemRef} value={value} status={g} />)}
              </ul>
            </section>
          );
        })}
      </div>
    </>
  );
}

function Row({ item, value: v, status }: { item: ItemRef; value: Progress; status: Status }) {
  const t = useT();
  const outside = item.startsWith('link:');
  const detail =
    status === 'finished'
      ? t('learn.status.finished', { date: formatDate(v.finishedAt!) })
      : status === 'saved'
        ? t('learn.status.saved', { date: formatDate(v.savedAt!) })
        : v.lessonsTotal
          ? t('learn.start.lessons', { done: v.lessonsDone?.length ?? 0, total: v.lessonsTotal })
          : v.pagesTotal
            ? t('learn.home.page', { page: (v.page ?? 0) + 1, total: v.pagesTotal })
            : t('learn.status.startedOutside', { date: formatDate(v.startedAt!) });
  const selfMarked = status === 'finished' && !item.startsWith('carried:');
  return <ListRow title={v.title} detail={detail} end={selfMarked ? <Tag>{t('learn.mine.selfMarked')}</Tag> : outside ? undefined : <Tag tone="ok">{t('learn.offline.tag')}</Tag>} to={pathOf(item)} />;
}

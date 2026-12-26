import { CircleCheck, ExternalLink, NotebookPen, SearchX } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { formatDate, useT } from '@/core';
import { Banner, Button, ButtonLink, Card, EmptyState, PageHeader } from '@/ui';
import { findCourse } from '../courses';
import { carriedAdapter } from '../adapters/carried';
import { useLoaded, useProgressOf } from '../parts/hooks';
import { ItemFacts, timeText } from '../parts/Items';
import { LeaveDialog } from '../parts/LeaveDialog';
import { NextCourses } from '../parts/NextCourses';
import { notesPath, stepPath } from '../paths';
import type { Course, ItemRef } from '../types';
import '../learn.css';

export default function CoursePage() {
  const course = findCourse(useParams().course);
  return course ? <CourseView course={course} /> : <CourseMissing />;
}

export function CourseMissing() {
  const t = useT();
  return (
    <>
      <PageHeader title={t('learn.name')} back={{ to: '/learn', label: t('learn.back') }} />
      <EmptyState icon={SearchX} title={t('learn.item.missing')}><p>{t('learn.lesson.missingDetail')}</p></EmptyState>
    </>
  );
}

function CourseView({ course }: { course: Course }) {
  const t = useT();
  const ref: ItemRef = `carried:${course.id}`;
  const { ready, progress: mine } = useProgressOf(ref);
  const item = useLoaded(carriedAdapter.list)?.find((i) => i.ref === ref);
  const [leaving, setLeaving] = useState(false);
  const done = mine?.lessonsDone ?? [];
  const current = course.lessons.find((l) => l.id === mine?.lesson) ?? course.lessons.find((l) => !done.includes(l.id)) ?? course.lessons[0]!;
  const step = current.id === mine?.lesson ? Math.min(mine.step ?? 0, current.steps.length - 1) : 0;
  const o = course.origin;
  return (
    <>
      <PageHeader title={course.title} intro={course.summary} back={{ to: '/learn', label: t('learn.back') }} />
      <div className="learn-page">
        <div className="learn-page__main ll-stack">
          {mine?.finishedAt && <Banner tone="ok" title={t('learn.course.done')}>{t('learn.course.doneDetail')}</Banner>}
          {ready && !mine?.finishedAt && (
            <div>
              <ButtonLink variant="primary" to={stepPath(course.id, current.id, step)}>
                {mine?.startedAt ? t('learn.course.continue', { title: current.title }) : t('learn.course.start')}
              </ButtonLink>
            </div>
          )}
          <section aria-labelledby="learn-lessons">
            <h2 id="learn-lessons" className="ll-visually-hidden">{t('learn.course.lessons')}</h2>
            <ol className="learn-lessons">
              {course.lessons.map((l, i) => (
                <li key={l.id}>
                  <Link to={stepPath(course.id, l.id, 0)}>
                    <span className="learn-lessons__number" aria-hidden>{done.includes(l.id) ? <CircleCheck size={26} /> : i + 1}</span>
                    <span>
                      <strong>{l.title}</strong>
                      <span className="ll-muted">{l.summary}</span>
                      <span className="ll-muted ll-small">{[timeText(t, l.minutes), done.includes(l.id) && t('learn.course.lessonDone')].filter(Boolean).join('. ')}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          </section>
          {mine?.finishedAt && <NextCourses ids={course.next} />}
          <div className="learn-actions learn-actions--quiet"><ButtonLink variant="quiet" icon={NotebookPen} to={notesPath(ref)}>{t('learn.item.notes')}</ButtonLink></div>
        </div>
        <div className="ll-stack">
          <section aria-labelledby="learn-outcomes" className="ll-card learn-outcomes">
            <h2 id="learn-outcomes">{t('learn.item.outcomes')}</h2>
            <ul>{course.outcomes.map((x) => <li key={x}>{x}</li>)}</ul>
          </section>
          <Card title={t('learn.item.facts')}>
            {item && <ItemFacts item={item} />}
            {o.type === 'lifelink' && !o.reviewedBy && <p className="ll-muted ll-small learn-facts__after">{t('learn.course.unreviewed')}</p>}
          </Card>
          {o.type === 'carried' && (
            <Card title={t('learn.course.source')}>
              <div className="ll-stack-s">
                <p>{t('learn.course.sourceDetail', { provider: o.provider, date: formatDate(o.dateCopied), reviewer: o.reviewedBy ?? '', changes: o.changes })}</p>
                <div><Button icon={ExternalLink} onClick={() => setLeaving(true)}>{t('learn.course.sourceLink')}</Button></div>
              </div>
            </Card>
          )}
        </div>
      </div>
      {leaving && o.type === 'carried' && <LeaveDialog url={o.sourceUrl} provider={o.provider} onClose={() => setLeaving(false)} />}
    </>
  );
}

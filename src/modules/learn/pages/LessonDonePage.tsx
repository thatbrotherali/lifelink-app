import { useParams } from 'react-router';
import { useT } from '@/core';
import { ButtonLink, PageHeader, ProgressRing } from '@/ui';
import { findCourse } from '../courses';
import { useProgressOf } from '../parts/hooks';
import { NextCourses } from '../parts/NextCourses';
import { stepPath } from '../paths';
import { CourseMissing } from './CoursePage';
import '../learn.css';

export default function LessonDonePage() {
  const t = useT();
  const params = useParams();
  const course = findCourse(params.course);
  const lesson = course?.lessons.find((l) => l.id === params.lesson);
  const { ready, progress: mine } = useProgressOf(`carried:${course?.id ?? ''}`);
  if (!course || !lesson) return <CourseMissing />;
  if (!ready) return null;
  const done = mine?.lessonsDone ?? [];
  // Opened by hand, without finishing: say nothing that did not happen.
  if (!done.includes(lesson.id)) return <CourseMissing />;
  const next = course.lessons.find((l) => !done.includes(l.id));
  return (
    <>
      <PageHeader
        title={t(next ? 'learn.lesson.done' : 'learn.course.done')}
        intro={t('learn.lesson.doneDetail', { title: lesson.title })}
        back={{ to: `/learn/course/${course.id}`, label: course.title }}
      />
      <div className="ll-stack ll-measure">
        <div className="learn-continue">
          <ProgressRing value={done.length} max={course.lessons.length} label={t('learn.course.progress')} />
          <p>{t('learn.start.lessons', { done: done.length, total: course.lessons.length })}</p>
        </div>
        <div className="learn-actions">
          {next && <ButtonLink variant="primary" to={stepPath(course.id, next.id, 0)}>{t('learn.lesson.nextLesson', { title: next.title })}</ButtonLink>}
          <ButtonLink to={`/learn/course/${course.id}`}>{t('learn.lesson.toCourse')}</ButtonLink>
        </div>
        {!next && <NextCourses ids={course.next} />}
      </div>
    </>
  );
}

import { Link, useParams } from 'react-router';
import { useT } from '@/core';
import { ButtonLink, Finish, Listen, PageHeader } from '@/ui';
import { listCatalogue } from '../adapters';
import { findCourse } from '../courses';
import { useLoaded, useProgressOf } from '../parts/hooks';
import { NextCourses } from '../parts/NextCourses';
import { pathOf, stepPath } from '../paths';
import { CourseMissing } from './CoursePage';
import '../learn.css';

/** What was covered comes from the lesson's own summary, and for a course from its own aims. Nothing else is claimed. */
export default function LessonDonePage() {
  const t = useT();
  const params = useParams();
  const items = useLoaded(listCatalogue);
  const course = findCourse(params.course);
  const lesson = course?.lessons.find((l) => l.id === params.lesson);
  const { ready, progress: mine } = useProgressOf(`carried:${course?.id ?? ''}`);
  if (!course || !lesson) return <CourseMissing />;
  if (!ready) return null;
  const done = mine?.lessonsDone ?? [];
  // Opened by hand, without finishing: say nothing that did not happen.
  if (!done.includes(lesson.id)) return <CourseMissing />;
  const next = course.lessons.find((l) => !done.includes(l.id));
  const after = next ? undefined : course.next.flatMap((id) => items?.find((i) => i.ref === `link:${id}`) ?? [])[0];
  return (
    <>
      <PageHeader title={t(next ? 'learn.lesson.done' : 'learn.course.done')} back={{ to: `/learn/course/${course.id}`, label: course.title }} />
      <div className="ll-stack ll-measure">
        <Finish
          title={next ? lesson.title : course.title}
          actions={next ? <ButtonLink variant="primary" to={stepPath(course.id, next.id, 0)}>{t('learn.lesson.nextLesson', { title: next.title })}</ButtonLink>
            : after && <ButtonLink variant="primary" to={pathOf(after.ref)}>{t('learn.course.nextOne', { title: after.title })}</ButtonLink>}
        >
          {next ? <p>{t('learn.done.lesson', { summary: lesson.summary })}</p> : (
            <>
              <h3>{t('learn.done.course')}</h3>
              <ul className="learn-plain">{course.outcomes.map((x) => <li key={x}>{x}</li>)}</ul>
            </>
          )}
          <p><Link to="/record/area/learning">{t('learn.done.record')}</Link></p>
        </Finish>
        <div className="learn-actions learn-actions--quiet">
          <Listen />
          <ButtonLink variant="quiet" to={`/learn/course/${course.id}`}>{t('learn.lesson.toCourse')}</ButtonLink>
        </div>
        <p className="ll-muted">{t('learn.start.lessons', { done: done.length, total: course.lessons.length })}</p>
        {!next && <NextCourses ids={course.next} />}
      </div>
    </>
  );
}

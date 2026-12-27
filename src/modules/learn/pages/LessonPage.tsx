import { useEffect } from 'react';
import { useNavigate, useParams } from 'react-router';
import { useT } from '@/core';
import { Button, ButtonLink, EmptyState, Listen, PageHeader } from '@/ui';
import { SearchX } from 'lucide-react';
import { findCourse } from '../courses';
import { Blocks } from '../parts/Blocks';
import { useSaving } from '../parts/hooks';
import { stepPath } from '../paths';
import { finishLesson, openStep } from '../progress';
import type { Course, Lesson } from '../types';
import '../learn.css';

/** One part of a lesson per page, so Back works, and a lesson can be left and resumed anywhere. */
export default function LessonPage() {
  const t = useT();
  const params = useParams();
  const course = findCourse(params.course);
  const lesson = course?.lessons.find((l) => l.id === params.lesson);
  const step = Number(params.step) - 1;
  if (!course || !lesson?.steps[step])
    return (
      <>
        <PageHeader title={t('learn.name')} back={{ to: course ? `/learn/course/${course.id}` : '/learn', label: course?.title ?? t('learn.back') }} />
        <EmptyState icon={SearchX} title={t('learn.lesson.missing')}><p>{t('learn.lesson.missingDetail')}</p></EmptyState>
      </>
    );
  return <Step course={course} lesson={lesson} step={step} />;
}

function Step({ course, lesson, step }: { course: Course; lesson: Lesson; step: number }) {
  const t = useT();
  const navigate = useNavigate();
  const saving = useSaving();
  const part = lesson.steps[step]!;
  const total = lesson.steps.length;
  useEffect(() => {
    void saving(openStep(`carried:${course.id}`, course.title, lesson.id, step, course.lessons.length));
  }, [saving, course, lesson, step]);
  const finish = async () => {
    const ok = await saving(finishLesson(`carried:${course.id}`, course.title, lesson.id, course.lessons.map((l) => l.id)));
    if (ok) await navigate(`/learn/course/${course.id}/${lesson.id}/done`, { replace: true });
  };
  return (
    <div className="learn-lesson" lang={course.language}>
      <PageHeader
        title={part.title}
        intro={`${lesson.title}. ${t('learn.lesson.step', { step: step + 1, total })}`}
        back={{ to: `/learn/course/${course.id}`, label: course.title }}
      />
      <div className="learn-steps" aria-hidden>{lesson.steps.map((s, i) => <span key={s.title} data-done={i <= step || undefined} />)}</div>
      {course.language === 'en' && <div className="learn-listen"><Listen key={step} /></div>}
      <Blocks blocks={part.blocks} />
      <div className="learn-lesson__nav">
        {step > 0 && <ButtonLink to={stepPath(course.id, lesson.id, step - 1)}>{t('learn.lesson.back')}</ButtonLink>}
        {step + 1 < total ? (
          <ButtonLink variant="primary" to={stepPath(course.id, lesson.id, step + 1)}>{t('learn.lesson.next')}</ButtonLink>
        ) : (
          <Button variant="primary" onClick={() => void finish()}>{t('learn.lesson.finish')}</Button>
        )}
      </div>
    </div>
  );
}

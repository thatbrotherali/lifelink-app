/** Lessons that ship with LifeLink: its own, and carried ones that a person has reviewed. */
import digitalBasics from './content/courses/digital-basics.json';
import type { Course } from './types';

/** Only files directly in content/carried. Unreviewed ones wait in content/carried/pending and are not bundled. */
const carriedFiles = import.meta.glob<Course>('./content/carried/*.json', { eager: true, import: 'default' });

/** Carried content needs the name of the person who checked it. No name, no showing. */
export function mayShow(course: Course): boolean {
  if (course.origin.type !== 'carried') return true;
  return Boolean(course.origin.reviewedBy?.trim() && course.origin.reviewedOn);
}

export const carriedCourses: Course[] = Object.values(carriedFiles);
export const courses: Course[] = [digitalBasics as unknown as Course, ...carriedCourses].filter(mayShow);

export const findCourse = (id: string | undefined): Course | undefined => courses.find((c) => c.id === id);

export const courseMinutes = (course: Course): number => course.lessons.reduce((sum, l) => sum + l.minutes, 0);

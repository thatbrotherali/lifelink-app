/** Carried: reviewed content that ships inside LifeLink and opens without a connection. */
import { courseMinutes, courses } from '../courses';
import type { Course, LearningItem } from '../types';
import type { ProviderAdapter } from './types';

const toItem = (c: Course): LearningItem => ({
  ref: `carried:${c.id}`,
  title: c.title,
  summary: c.summary,
  outcomes: c.outcomes,
  topics: c.topics,
  keywords: c.keywords,
  kind: 'course',
  level: c.level,
  minutes: courseMinutes(c),
  provider: c.origin.type === 'carried' ? c.origin.provider : 'LifeLink',
  country: null,
  language: new Intl.DisplayNames('en', { type: 'language' }).of(c.language) ?? c.language,
  cost: 'free',
  signIn: 'not-needed',
  licence: c.licence,
  attribution: c.attribution,
  offline: true,
  notices: [],
});

export const carriedAdapter: ProviderAdapter = {
  kind: 'carried',
  list: async () => courses.map(toItem),
  find: async (ref) => courses.map(toItem).find((i) => i.ref === ref),
  destination: async (ref) => ({ type: 'internal', path: `/learn/course/${ref.slice('carried:'.length)}` }),
};

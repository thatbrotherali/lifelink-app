/** The shapes of "Find your starting point". docs/PLACEMENT.md explains the design. */

export const SUBJECTS = ['language', 'maths', 'science', 'world', 'digital'] as const;
export type Subject = (typeof SUBJECTS)[number];

export const BANDS = [1, 2, 3, 4, 5, 6] as const;
export type Band = (typeof BANDS)[number];

export type Figure =
  | { kind: 'table'; caption: string; head: string[]; rows: string[][] }
  | { kind: 'bars'; caption: string; bars: { label: string; value: number }[] }
  | { kind: 'fraction'; caption: string; parts: number; shaded: number };

/** One entry of questions/<subject>.json. "I don't know this yet" is added by the app. */
export interface Question {
  id: string;
  subject: Subject;
  band: Band;
  /** For writers only. */
  skill: string;
  passage?: string;
  figure?: Figure;
  prompt: string;
  options: { text: string; right: boolean }[];
  why: string;
}

export const LEARNERS = ['adult', 'young'] as const;
export type Learner = (typeof LEARNERS)[number];

/** What the member wants to do first. Each one but the last belongs to a subject. */
export const GOALS = ['language', 'maths', 'digital', 'science', 'world', 'unsure'] as const;
export type Goal = (typeof GOALS)[number];

/** paths.json: catalogue ids, or "course:<id>" for a course inside LifeLink, best first. */
export type Paths = Partial<Record<Subject, Partial<Record<`${Band}`, Partial<Record<Learner, string[]>>>>>>;

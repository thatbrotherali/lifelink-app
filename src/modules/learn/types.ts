/** The shapes of learning data. docs/LEARN_CONTENT.md explains them for people who add content. */

export const TOPICS = ['devices', 'safety', 'english', 'maths', 'science', 'world', 'money', 'work', 'health', 'services'] as const;
export type TopicId = (typeof TOPICS)[number];

export const LEVELS = ['beginner', 'introductory', 'intermediate', 'advanced', 'children', 'not-stated'] as const;
export type Level = (typeof LEVELS)[number];

export const SIGN_INS = ['not-needed', 'none-seen', 'optional', 'unknown'] as const;
/** optional: not needed to read, but an account adds something. unknown: say so, never guess. */
export type SignIn = (typeof SIGN_INS)[number];

export const ITEM_KINDS = ['lesson', 'article', 'links', 'course', 'collection'] as const;
export type ItemKind = (typeof ITEM_KINDS)[number];

export interface Licence {
  name: string;
  url: string | null;
  note?: string;
}

/** Something a member should know for a while. It disappears by itself after `until` (ISO date with zone). */
export interface Notice {
  id: string;
  short: string;
  text: string;
  until: string;
}

export interface Provider {
  id: string;
  name: string;
  url: string;
  adapter: AdapterKind;
  licence: Licence;
  attribution: string;
  /** Where rules and examples come from, when that matters. */
  country: string | null;
  language: string;
  cost: 'free';
  signIn: SignIn;
  /** Date the facts were checked. */
  checked: string;
  notices: Notice[];
}

/** One line of content/catalogue.json. */
export interface CatalogueEntry {
  id: string;
  provider: string;
  title: string;
  url: string;
  topics: TopicId[];
  kind: ItemKind;
  level: Level;
  minutes: number | null;
  summary: string;
  outcomes: string[];
  keywords: string;
  /** Set when it was made for adults. Starting paths never give it to young people. */
  audience?: 'adults';
  /** opened: a person or agent read the page. listing: its address is in the provider's own listing. */
  evidence: 'opened' | 'listing';
}

/* ---- Lessons shown inside LifeLink ---- */

export interface CheckOption {
  text: string;
  right: boolean;
  /** Shown after answering, for right and wrong answers alike. */
  why: string;
}
export type Block =
  | { type: 'heading' | 'text'; text: string }
  | { type: 'list'; ordered: boolean; items: string[] }
  | { type: 'note'; tone: 'info' | 'warn'; title?: string; text: string }
  | { type: 'phones'; title: string; android: string[]; iphone: string[] }
  | { type: 'example'; title: string; text: string }
  | { type: 'check'; id: string; question: string; options: CheckOption[] };

export interface LessonStep {
  title: string;
  blocks: Block[];
}
export interface Lesson {
  id: string;
  title: string;
  summary: string;
  minutes: number;
  steps: LessonStep[];
}

export type CourseOrigin =
  | { type: 'lifelink'; reviewedBy: string | null }
  | {
      type: 'carried';
      provider: string;
      sourceUrl: string;
      dateCopied: string;
      changes: string;
      /** Nobody has checked it while this is null, and LifeLink then refuses to show it. */
      reviewedBy: string | null;
      reviewedOn: string | null;
    };

export interface Course {
  format: 'lifelink-course';
  version: 1;
  id: string;
  title: string;
  summary: string;
  language: string;
  level: Level;
  topics: TopicId[];
  keywords: string;
  outcomes: string[];
  licence: Licence;
  attribution: string;
  updated: string;
  origin: CourseOrigin;
  lessons: Lesson[];
  /** Catalogue ids offered at the end. */
  next: string[];
}

/* ---- One view of anything a member can learn from ---- */

export type AdapterKind = 'link' | 'carried' | 'imported' | 'connected';
/** "<adapter>:<id>", for example "link:qld-phone-basics". Used as the key for progress and notes. */
export type ItemRef = `${AdapterKind}:${string}`;

export interface LearningItem {
  ref: ItemRef;
  title: string;
  summary: string;
  outcomes: string[];
  topics: TopicId[];
  keywords: string;
  kind: ItemKind;
  level: Level;
  minutes: number | null;
  provider: string;
  country: string | null;
  language: string;
  cost: 'free';
  signIn: SignIn;
  licence: Licence;
  attribution: string;
  /** True only when it opens without a connection. */
  offline: boolean;
  /** For outside items: how well the address was checked, and when. */
  evidence?: 'opened' | 'listing';
  checked?: string;
  notices: Notice[];
}

export type Destination =
  /** Leaves LifeLink. Always shown through LeaveDialog, never in a frame. */
  | { type: 'external'; url: string; host: string; provider: string }
  | { type: 'internal'; path: string };

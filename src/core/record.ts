/**
 * "My record" shows a member how they are doing in four parts of life. Each module may add plain facts it already
 * keeps on this device. They are only put together while My record is open, and never leave the device by themselves.
 */
export const RECORD_AREAS = ['health', 'learning', 'safety', 'work'] as const;
export type RecordArea = (typeof RECORD_AREAS)[number];
export interface RecordFact {
  area: RecordArea;
  /** "now": how things are. "next": something to do. "done": something achieved, with a date. */
  kind: 'now' | 'next' | 'done';
  title: string;
  detail?: string;
  /** ISO date or time. */
  at?: string;
  to?: string;
  /** Someone else confirmed it. */
  proof?: { by: string; link: string; hours?: number; skills?: string[] };
}
type Loader = () => Promise<RecordFact[]>;
const loaders = new Map<string, Loader>();
/** Called by the shell for every module. */
export const registerRecord = (id: string, load?: Loader): void => {
  if (load) loaders.set(id, load);
};
/** A part that cannot be read now, for example because it is locked, is left out. */
export const recordFacts = async (): Promise<RecordFact[]> =>
  (await Promise.all([...loaders.values()].map((load) => load().catch(() => [] as RecordFact[])))).flat();

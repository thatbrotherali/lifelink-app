/**
 * What a member may do as work: the certificates they hold, and their own answer to "am I fit for work this week?". Each
 * module may add what it keeps on this device. Only whoever books work reads it, and it never leaves the device by itself.
 * It never holds a reason, a diagnosis or a failed test.
 */
export interface Held {
  /** Id in docs/civic-credits/data/qualifications.json. */
  id: string;
  /** "test": passed here. "checked": the issuer said yes. "told": the member says so and nobody has checked. */
  proof: 'test' | 'checked' | 'told';
  /** ISO days. */
  at: string;
  until?: string;
}
/** "change": fit, if something about the work is changed. "rest": not now. No reason is kept. */
export interface Fit { day: string; answer: 'yes' | 'change' | 'rest' }
export interface Ready { held?: Held[]; fit?: Fit }
type Loader = () => Promise<Ready>;

export const FIT_DAYS = 7;
const loaders = new Map<string, Loader>();
/** Called by the shell for every module. */
export const registerReady = (id: string, load?: Loader): void => { if (load) loaders.set(id, load); };

/** The day on this device's own calendar, as YYYY-MM-DD. */
export const isoDay = (d = new Date()): string => [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
export const addDays = (day: string, n: number): string => { const [y, m, d] = day.split('-').map(Number); return isoDay(new Date(y!, m! - 1, d! + n)); };
export const isCurrent = (h: Held, today = isoDay()): boolean => h.proof !== 'told' && (!h.until || h.until >= today);
export const fitNow = (f: Fit | undefined, today = isoDay()): Fit | undefined => (f && f.day <= today && addDays(f.day, FIT_DAYS) > today ? f : undefined);
/** Each group in `needs` is met by any one of its certificates. Returns the groups that are still open. */
export const stillNeeded = (needs: string[][], held: Held[], today = isoDay()): string[][] => {
  const have = new Set(held.filter((h) => isCurrent(h, today)).map((h) => h.id));
  return needs.filter((any) => !any.some((id) => have.has(id)));
};
export async function readyNow(): Promise<{ held: Held[]; fit?: Fit }> {
  const all = await Promise.all([...loaders.values()].map((load) => load().catch((): Ready => ({}))));
  return { held: all.flatMap((r) => r.held ?? []), fit: fitNow(all.find((r) => r.fit)?.fit) };
}

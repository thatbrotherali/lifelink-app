/** What a member can carry on with, for Home. Each module answers from what is on this device. Others may see Home: nothing private. */
export interface Resume {
  title: string;
  detail?: string;
  to: string;
  /** waiting: someone needs the member. soon: it has a day. unfinished: they were in the middle of it. recent: they may want it again. */
  why: 'waiting' | 'soon' | 'unfinished' | 'recent';
  /** ISO. For "soon", when it is; otherwise when it was last touched. */
  at?: string;
}
type Loader = () => Promise<Resume[]>;
const loaders = new Map<string, Loader>();
/** Called by the shell for every module. */
export const registerResume = (id: string, load?: Loader): void => {
  if (load) loaders.set(id, load);
};
const ORDER = ['waiting', 'soon', 'unfinished', 'recent'];
/** The one that matters most first: what is soonest, or was touched last. A module that cannot answer is left out. */
export const sortResumes = <T extends Resume>(list: T[]): T[] =>
  [...list].sort((a, b) => ORDER.indexOf(a.why) - ORDER.indexOf(b.why)
    || (a.why === 'soon' ? (a.at ?? '9999').localeCompare(b.at ?? '9999') : (b.at ?? '').localeCompare(a.at ?? '')));
export async function resumes(): Promise<(Resume & { module: string })[]> {
  const all = await Promise.all([...loaders].map(([module, load]) => load().then((l) => l.map((r) => ({ ...r, module })), () => [])));
  return sortResumes(all.flat());
}

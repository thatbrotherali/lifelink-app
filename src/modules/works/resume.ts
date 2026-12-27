import { t, type Resume } from '@/core';
import { helpers, isOver, mine, works } from './store';
import { dayText } from './parts/WorkRow';

/** For who does the work, and for who posted it. */
export async function resume(): Promise<Resume[]> {
  const [known, own, people] = await Promise.all([works.list(), mine.list(), helpers.list()]);
  const taken = own.filter((e) => e.value.state === 'taken').flatMap((e): Resume[] => {
    const w = known.find((k) => k.key === e.key)?.value.work;
    return w ? [{ title: w.title, detail: w.day ? dayText(w.day) : t('works.mine.taken'), to: `/works/item/${w.id}`, why: w.day ? 'soon' : 'unfinished', at: w.day ?? w.at }] : [];
  });
  const posted = known.map((k) => k.value).filter((k) => k.from === 'me').flatMap(({ work: w }): Resume[] => {
    const down = people.filter((h) => h.key.startsWith(`${w.id}/`) && !h.value.claim.off);
    const open = down.filter((h) => !h.value.done).length;
    if (open) return [{ title: w.title, detail: t('works.resume.confirm', { count: open }), to: `/works/item/${w.id}`, why: 'waiting', at: w.at }];
    return isOver(w) || down.length ? [] : [{ title: w.title, detail: t('works.down', { count: 0, people: w.people }), to: `/works/item/${w.id}`, why: 'unfinished', at: w.at }];
  });
  return [...taken, ...posted];
}

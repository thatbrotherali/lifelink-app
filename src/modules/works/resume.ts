import { t, type Resume } from '@/core';
import { dayText } from './parts/WorkRow';
import { drafts, helpers, helperStage, mine, organiserStage, today, works } from './store';

/** For who does the work, and for who posted it. Each says the one next thing. */
export async function resume(): Promise<Resume[]> {
  const [known, own, people, draft] = await Promise.all([works.list(), mine.list(), helpers.list(), drafts.get('new')]);
  const helping = own.flatMap(({ key, value: m }): Resume[] => {
    const w = known.find((k) => k.key === key)?.value.work;
    const stage = helperStage(m);
    if (!w || (stage !== 'tell' && stage !== 'waiting' && stage !== 'ask')) return [];
    const soon = stage === 'waiting' && !!w.day && w.day >= today();
    return [{ title: w.title, detail: soon ? dayText(w.day!) : t(`works.mine.${stage}`, { org: w.org }), to: `/works/item/${w.id}`, why: soon ? 'soon' : 'unfinished', at: soon ? w.day : m.at }];
  });
  const posted = known.map((k) => k.value).filter((k) => k.from === 'me').flatMap((k): Resume[] => {
    const stage = organiserStage(k, people.filter((h) => h.key.startsWith(`${k.work.id}/`)).map((h) => h.value));
    if (stage === 'closed' || stage === 'over' || stage === 'finished') return [];
    if (stage === 'early' || stage === 'full') {
      const down = people.filter((h) => h.key.startsWith(`${k.work.id}/`) && !h.value.claim.off).length;
      return [{ title: k.work.title, detail: k.work.day ? dayText(k.work.day) : t('works.down', { count: down, people: k.work.people }), to: `/works/item/${k.work.id}`, why: k.work.day ? 'soon' : 'unfinished', at: k.work.day ?? k.work.at }];
    }
    return [{ title: k.work.title, detail: t(`works.stage.${stage}`), to: `/works/item/${k.work.id}`, why: stage === 'confirm' || stage === 'proof' ? 'waiting' : 'unfinished', at: k.work.at }];
  });
  const writing: Resume[] = draft?.value.title ? [{ title: draft.value.title, detail: t('works.draft'), to: '/works/new', why: 'unfinished', at: draft.at }] : [];
  return [...helping, ...posted, ...writing];
}

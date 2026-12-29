import { fitNow, formatDate, t, type RecordFact } from '@/core';
import { lastFit } from './fit';
import { byId, held, stateOf } from './data';

const day = (d: string) => formatDate(new Date(`${d}T00:00`), { dateStyle: 'medium' });
export async function record(): Promise<RecordFact[]> {
  const week: RecordFact[] = fitNow(await lastFit()) ? [] : [{ area: 'health', kind: 'next', title: t('skills.fit'), detail: t('skills.fit.detail'), to: '/skills/fit' }];
  return [...week, ...(await certificates())];
}
async function certificates(): Promise<RecordFact[]> {
  const mine = (await held.list()).flatMap(({ value: h }) => { const q = byId(h.id); return q ? [{ h, q, state: stateOf(h) }] : []; });
  if (!mine.length) return [{ area: 'learning', kind: 'next', title: t('skills.record.first'), detail: t('skills.record.first.detail'), to: '/skills' }];
  return mine.map(({ h, q, state }) => {
    const to = `/skills/${q.id}`;
    if (state === 'told') return { area: 'learning', kind: 'next', title: q.name, detail: t('skills.state.told'), to };
    if (state === 'ended' || state === 'soon') return { area: 'learning', kind: 'next', title: q.name, detail: t(`skills.record.${state}`, { date: day(h.until!) }), to };
    return { area: 'learning', kind: 'done', title: h.proof === 'test' ? t('skills.record.test', { name: q.name }) : q.name, at: h.at, to };
  });
}

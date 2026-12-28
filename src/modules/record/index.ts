import { FolderHeart } from 'lucide-react';
import { lazy } from 'react';
import { memberPlace, t, vault, type LifeLinkModule } from '@/core';
import { strings } from './strings';

const module: LifeLinkModule = {
  id: 'record',
  nameKey: 'record.name',
  descriptionKey: 'record.description',
  icon: FolderHeart,
  area: 'home',
  order: 8,
  placement: 'home',
  status: 'ready',
  routes: [
    { path: '', load: () => import('./pages/RecordPage') },
    { path: 'area/:area', load: () => import('./pages/AreaPage') },
    { path: 'area/:area/check', load: () => import('./pages/CheckPage') },
    { path: 'stand', load: () => import('./stand/pages/StandPage') },
    { path: 'stand/tell', load: () => import('./stand/pages/TellPage') },
    { path: 'stand/tell/:part', load: () => import('./stand/pages/TellPage') },
    { path: 'stand/paper', load: () => import('./stand/pages/PaperPage') },
    { path: 'due', load: () => import('./stand/pages/DuePage') },
    { path: 'due/add', load: () => import('./stand/pages/AskedPage') },
    { path: 'due/:id', load: () => import('./stand/pages/DueItemPage') },
    { path: 'helper', load: () => import('./helper/HelperPage') },
    { path: 'cv', load: () => import('./pages/CvPage') },
    { path: 'cv/add', load: () => import('./pages/EntryPage') },
    { path: 'cv/entry/:id', load: () => import('./pages/EntryPage') },
  ],
  find: async () => [
    { title: t('record.due'), detail: t('record.due.intro'), to: '/record/due', words: 'entitled entitlement entitlements rights owed benefits payments claim aid help deserve eligible poverty' },
    { title: t('record.stand'), detail: t('record.name'), to: '/record/stand', words: 'status situation standing citizen refugee member situation summary' },
    { title: t('record.track.add'), detail: t('record.due'), to: '/record/due/add', words: 'track tracker request reference number case waiting application appeal status' },
    { title: t('record.helper'), detail: t('record.helper.row'), to: '/record/helper', words: 'helper carer guardian support worker family trusted person assist setup together' },
    { title: t('record.cv'), detail: t('record.name'), to: '/record/cv', words: 'resume curriculum vitae job application skills certificate experience' },
    ...(['health', 'learning', 'safety', 'work'] as const).map((a) => ({ title: t(`record.area.${a}`), detail: t('record.name'), to: `/record/area/${a}`, words: 'goal goals progress improve track check' })),
  ],
  // Others may see Home, so it says only that there is a next step, and only while the private space is open.
  resume: async () => {
    if (vault.getStatus() !== 'unlocked') return [];
    const { kept, lastDay, sorted, stand } = await import('./stand/dues');
    const [me, where, marks] = [await stand.get('me'), await memberPlace.get('now'), await kept.list()];
    if (!me) return [];
    const next = sorted(me, where, Object.fromEntries(marks.map((m) => [m.key, m.value]))).open[0];
    if (!next) return [];
    const last = lastDay(next, me);
    return [{ title: t('record.nextStep'), to: '/record/stand', ...(last ? { why: 'soon' as const, at: `${last}T12:00:00` } : { why: 'unfinished' as const, at: me.at }) }];
  },
  strings,
  // Only while someone is helping.
  HomeCard: lazy(() => import('./helper/HomeCard')),
  // Everything here is private, except who helped: that has to be seen while the private space is locked. Nothing is offered to an AI, to the government, or to anyone else.
  stores: { entries: 'private', goals: 'private', checks: 'private', about: 'private', drafts: 'private', stand: 'private', dues: 'private', helpers: 'standard' },
};

export default module;

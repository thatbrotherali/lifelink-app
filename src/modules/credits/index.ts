import { Coins } from 'lucide-react';
import { t, type LifeLinkModule } from '@/core';
import { strings } from './strings';

/** The plan's full Civic Credits system as practice: the working groups' papers, and an engine that keeps to their rules. */
const module: LifeLinkModule = {
  id: 'credits',
  nameKey: 'credits.name',
  descriptionKey: 'credits.description',
  icon: Coins,
  area: 'home',
  order: 76,
  status: 'ready',
  placement: 'home',
  routes: [
    { path: '', load: () => import('./pages/FrontPage') },
    { path: 'shift', load: () => import('./pages/ShiftPage') },
    { path: 'spend', load: () => import('./pages/SpendPage') },
    { path: 'jobs', load: () => import('./pages/JobsPage') },
    { path: 'jobs/:id', load: () => import('./pages/JobPage') },
    { path: 'town', load: () => import('./pages/TownPage') },
    { path: 'pool', load: () => import('./pages/PoolPage') },
    { path: 'cheat', load: () => import('./pages/CheatPage') },
    { path: 'papers', load: () => import('./pages/PapersPage') },
    { path: 'papers/:id', load: () => import('./pages/PaperPage') },
    { path: 'groups', load: () => import('./pages/GroupsPage') },
    { path: 'groups/:id', load: () => import('./pages/GroupPage') },
    { path: 'changes', load: () => import('./pages/ChangesPage') },
    { path: 'open', load: () => import('./pages/OpenPage') },
  ],
  find: async () => [
    { title: t('credits.name'), detail: t('credits.description'), to: '/credits', words: 'civic credits money currency practice simulation' },
    { title: t('credits.pool'), detail: t('credits.name'), to: '/credits/pool', words: 'funding fund royalties dividend resources coal gas donate give unused wealthy share who pays' },
    ...([['jobs', 'pay rate wage hour job credits'], ['town', 'treasury reserve cover supply'], ['cheat', 'security fraud attack threat'], ['papers', 'working papers framework standards law'],
      ['groups', 'working groups members minutes'], ['changes', 'law government minister administrative changes legislation reform act parliament'], ['open', 'decisions undecided lawyer expert']] as const).map(([p, words]) => ({ title: t(`credits.${p}`), detail: t('credits.name'), to: `/credits/${p}`, words })),
  ],
  strings,
  stores: { practice: 'standard', pool: 'standard' },
};

export default module;

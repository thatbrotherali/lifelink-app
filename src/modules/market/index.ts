import { Store } from 'lucide-react';
import { t, type LifeLinkModule } from '@/core';
import { strings } from './strings';

const module: LifeLinkModule = {
  id: 'market',
  nameKey: 'market.name',
  descriptionKey: 'market.description',
  icon: Store,
  area: 'market',
  order: 70,
  status: 'ready',
  // Behind a dividing line, apart from everything else.
  placement: 'market',
  routes: [
    { path: '', load: () => import('./pages/FrontPage') },
    { path: 'credits', load: () => import('./pages/CreditsPage') },
    { path: 'ledger', load: () => import('./pages/LedgerPage') },
    { path: 'join', load: () => import('./pages/JoinPage') },
    { path: 'rules', load: () => import('./pages/RulesPage') },
  ],
  find: async () => [{ title: t('market.name'), detail: t('market.description'), to: '/market', words: 'shop shopping buy sell purchase order' }, ...(['credits', 'ledger', 'join', 'rules'] as const).map((p) => ({ title: t(`market.${p}`), detail: t('market.name'), to: `/market/${p}`, words: 'civic credits business sponsor donate volunteer ads offers' }))],
  strings,
  stores: { moves: 'standard', pledges: 'standard', shifts: 'standard', interest: 'standard' },
};

export default module;

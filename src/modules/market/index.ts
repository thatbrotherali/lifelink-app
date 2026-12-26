import { Store } from 'lucide-react';
import type { LifeLinkModule } from '@/core';
import { strings } from './strings';

const module: LifeLinkModule = {
  id: 'market',
  nameKey: 'market.name',
  descriptionKey: 'market.description',
  icon: Store,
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
  strings,
  stores: { moves: 'standard', pledges: 'standard', shifts: 'standard', interest: 'standard' },
};

export default module;

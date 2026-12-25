import { UserRound } from 'lucide-react';
import type { LifeLinkModule } from '@/core';
import { strings } from './strings';

const module: LifeLinkModule = {
  id: 'me',
  nameKey: 'me.name',
  descriptionKey: 'me.description',
  icon: UserRound,
  order: 60,
  status: 'ready',
  placement: 'me',
  routes: [
    { path: '', load: () => import('./MePage') },
    { path: 'card', load: () => import('./CardPage') },
    { path: 'credits', load: () => import('./CreditsPage') },
    { path: 'settings', load: () => import('./settings/SettingsPage') },
    { path: 'privacy', load: () => import('./PrivacyPage') },
  ],
  strings,
  stores: { credits: 'standard' },
};

export default module;

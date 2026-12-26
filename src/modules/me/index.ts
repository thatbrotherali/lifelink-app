import { UserRound } from 'lucide-react';
import { t, type LifeLinkModule } from '@/core';
import { strings } from './strings';

const module: LifeLinkModule = {
  id: 'me',
  nameKey: 'me.name',
  descriptionKey: 'me.description',
  icon: UserRound,
  area: 'home',
  order: 80,
  status: 'ready',
  placement: 'me',
  routes: [
    { path: '', load: () => import('./MePage') },
    { path: 'card', load: () => import('./CardPage') },
    { path: 'settings', load: () => import('./settings/SettingsPage') },
    { path: 'privacy', load: () => import('./PrivacyPage') },
  ],
  find: async () => [
    { title: t('me.card.title'), detail: t('me.name'), to: '/me/card', words: 'qr code contact' },
    { title: t('me.settings'), detail: t('me.settings.row'), to: '/me/settings', words: 'dark light theme text size language lock passcode export delete install notifications big buttons' },
    { title: t('me.privacy'), detail: t('me.privacy.row'), to: '/me/privacy', words: 'data safe' },
  ],
  strings,
};

export default module;

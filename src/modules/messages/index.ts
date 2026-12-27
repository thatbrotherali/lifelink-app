import { UsersRound } from 'lucide-react';
import { alerts, session, t, type LifeLinkModule } from '@/core';
import { account, accountProvider } from './account';
import { alertChannel } from './alerts';
import { provideCircle } from './circle';
import { connection, phase } from './connection';
import { strings } from './strings';

const module: LifeLinkModule = {
  id: 'messages',
  nameKey: 'messages.name',
  descriptionKey: 'messages.description',
  tabKey: 'messages.tab',
  icon: UsersRound,
  area: 'people',
  order: 10,
  status: 'ready',
  routes: [
    { path: '', load: () => import('./pages/MessagesPage') },
    { path: 'chat/:roomId', load: () => import('./pages/MessagesPage') },
    { path: 'chat/:roomId/details', load: () => import('./pages/DetailsPage') },
    // Ready before they are opened, so that a face can travel there from the ring.
    { path: 'person/:roomId', load: () => import('./pages/PersonPage'), preload: true },
    { path: 'example/:id', load: () => import('./pages/ExamplePage'), preload: true },
    { path: 'example/:id/call', load: () => import('./pages/ExampleCallPage') },
    { path: 'contact/new', load: () => import('./pages/ContactFormPage') },
    { path: 'contact/:id', load: () => import('./pages/ContactPage'), preload: true },
    { path: 'contact/:id/edit', load: () => import('./pages/ContactFormPage') },
    { path: 'new', load: () => import('./pages/NewPage') },
    { path: 'connect', load: () => import('./pages/ConnectPage') },
    { path: 'account', load: () => import('./pages/AccountPage') },
    { path: 'recovery', load: () => import('./pages/RecoveryPage') },
  ],
  resume: async () => (await import('./resume')).resume(),
  find: async () => [{ title: t('messages.name'), detail: t('messages.description'), to: '/messages', words: 'call phone ring message text write chat talk send photo friend family mum mom dad sister brother contact video' }],
  strings,
  stores: { contacts: 'standard', account: 'standard', session: 'private', cache: 'private', outbox: 'private' },
  // The access token and keys must not end up in a file that is not encrypted.
  notExported: ['session', 'cache'],
  start() {
    const provider = accountProvider(async () => void (await connection.signOut(true)));
    const stop = session.registerAccountProvider(provider);
    const stopConnection = connection.start();
    const stopCircle = provideCircle();
    const stopChannel = alerts.registerChannel(alertChannel);
    return () => {
      stop();
      stopConnection();
      stopChannel();
      stopCircle();
    };
  },
  async exportData() {
    if (!account.get()) return undefined;
    const p = phase.get();
    if (p.is !== 'open') throw new Error('Messages is not open');
    return p.messaging.exportText();
  },
  async deleteData() {
    // Always removes everything here. Failing means that the server still lists this device.
    if (!(await connection.signOut(true))) throw new Error('The messaging server could not be told');
  },
};

export default module;

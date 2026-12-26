import { MessagesSquare } from 'lucide-react';
import { lazy } from 'react';
import { alerts, session, type LifeLinkModule } from '@/core';
import { account, accountProvider } from './account';
import { alertChannel } from './alerts';
import { connection, phase } from './connection';
import { strings } from './strings';

const module: LifeLinkModule = {
  id: 'messages',
  nameKey: 'messages.name',
  descriptionKey: 'messages.description',
  icon: MessagesSquare,
  order: 10,
  status: 'ready',
  routes: [
    { path: '', load: () => import('./pages/MessagesPage') },
    { path: 'chat/:roomId', load: () => import('./pages/MessagesPage') },
    { path: 'chat/:roomId/details', load: () => import('./pages/DetailsPage') },
    { path: 'new', load: () => import('./pages/NewPage') },
    { path: 'connect', load: () => import('./pages/ConnectPage') },
    { path: 'account', load: () => import('./pages/AccountPage') },
    { path: 'recovery', load: () => import('./pages/RecoveryPage') },
  ],
  HomeCard: lazy(() => import('./HomeCard')),
  strings,
  stores: { account: 'standard', session: 'private', cache: 'private', outbox: 'private' },
  // The access token and keys must not end up in a file that is not encrypted.
  notExported: ['session', 'cache'],
  start() {
    const provider = accountProvider(async () => void (await connection.signOut(true)));
    const stop = session.registerAccountProvider(provider);
    const stopConnection = connection.start();
    const stopChannel = alerts.registerChannel(alertChannel);
    return () => {
      stop();
      stopConnection();
      stopChannel();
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

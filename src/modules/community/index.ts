import { UsersRound } from 'lucide-react';
import { lazy } from 'react';
import type { LifeLinkModule } from '@/core';
import { strings } from './strings';

const module: LifeLinkModule = {
  id: 'community',
  nameKey: 'community.name',
  descriptionKey: 'community.description',
  icon: UsersRound,
  order: 50,
  status: 'ready',
  routes: [
    { path: '', load: () => import('./pages/FrontPage') },
    { path: 'new/:kind', load: () => import('./pages/FormPage') },
    { path: 'add', load: () => import('./pages/AddPage') },
    { path: 'item/:id', load: () => import('./pages/ItemPage') },
    { path: 'item/:id/edit', load: () => import('./pages/FormPage') },
    { path: 'item/:id/room', load: () => import('./pages/RoomPage') },
  ],
  HomeCard: lazy(() => import('./parts/HomeCard')),
  strings,
  stores: { items: 'standard', tallies: 'standard', answers: 'standard' },
};

export default module;

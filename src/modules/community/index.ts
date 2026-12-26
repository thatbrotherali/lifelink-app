import { CalendarHeart } from 'lucide-react';
import { lazy } from 'react';
import { t, type LifeLinkModule } from '@/core';
import { KINDS } from './items';
import { strings } from './strings';

const module: LifeLinkModule = {
  id: 'community',
  nameKey: 'community.name',
  descriptionKey: 'community.description',
  tabKey: 'community.tab',
  icon: CalendarHeart,
  area: 'people',
  order: 60,
  placement: 'tab',
  status: 'ready',
  routes: [
    { path: '', load: () => import('./pages/FrontPage') },
    { path: 'new/:kind', load: () => import('./pages/FormPage') },
    { path: 'add', load: () => import('./pages/AddPage') },
    { path: 'item/:id', load: () => import('./pages/ItemPage') },
    { path: 'item/:id/edit', load: () => import('./pages/FormPage') },
    { path: 'item/:id/room', load: () => import('./pages/RoomPage') },
  ],
  HomeRow: lazy(() => import('./parts/HomeRow')),
  find: async () => KINDS.map((k) => ({ title: t(`community.kind.${k}`), detail: t('community.new'), to: `/community/new/${k}`, words: 'community volunteer calendar vote' })),
  strings,
  stores: { items: 'standard', tallies: 'standard', answers: 'standard' },
};

export default module;

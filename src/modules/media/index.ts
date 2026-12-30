import { Headphones } from 'lucide-react';
import { lazy } from 'react';
import { t, type LifeLinkModule } from '@/core';
import { strings } from './strings';

/** One door to the open libraries of the world. What is the member's own (music, books, making) is next door, in `create`. */
const module: LifeLinkModule = {
  id: 'media',
  nameKey: 'media.name',
  descriptionKey: 'media.description',
  tabKey: 'media.tab',
  icon: Headphones,
  area: 'enjoy',
  order: 29,
  status: 'ready',
  routes: [
    { path: '', load: () => import('./pages/FrontPage') },
    { path: 'search', load: () => import('./pages/SearchPage') },
    { path: 'saved', load: () => import('./pages/SavedPage') },
    { path: 'services', load: () => import('./pages/ServicesPage') },
    { path: 'makers', load: () => import('./pages/MakersPage') },
    { path: ':kind', load: () => import('./pages/KindPage') },
    { path: ':kind/:source/:id', load: () => import('./pages/ItemPage') },
  ],
  async find() {
    const [{ KINDS }, { default: services }] = await Promise.all([import('./types'), import('./services.json')]);
    return [
      { title: t('media.name'), detail: t('media.description'), to: '/media', words: 'bored boring fun funny laugh entertain entertainment something to do media' },
      ...KINDS.map((k) => ({ title: t(`media.kind.${k}`), detail: t('media.name'), to: `/media/${k}`, words: t(`media.words.${k}`) })),
      { title: t('media.services'), detail: t('media.services.detail'), to: '/media/services', words: services.map((s) => s.name).join(' ') + ' tv television streaming netflix library card' },
      { title: t('media.makers'), detail: t('media.makers.detail'), to: '/media/makers', words: 'royalties artists paid credits' },
      { title: t('media.saved'), detail: t('media.name'), to: '/media/saved', words: 'list later' },
    ];
  },
  Dock: lazy(() => import('./parts/Dock')),
  strings,
  stores: { saved: 'standard', places: 'standard', prefs: 'standard', used: 'standard' },
};

export default module;

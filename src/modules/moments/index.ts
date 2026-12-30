import { Sparkles } from 'lucide-react';
import { t, type LifeLinkModule } from '@/core';
import { strings } from './strings';

/** What social media is good for, without the selling: small news between people who know each other, and a page that ends. */
const module: LifeLinkModule = {
  id: 'moments',
  nameKey: 'moments.name',
  descriptionKey: 'moments.description',
  tabKey: 'moments.name',
  icon: Sparkles,
  area: 'people',
  order: 15,
  placement: 'tab',
  status: 'ready',
  routes: [
    { path: '', load: () => import('./pages/FrontPage') },
    { path: 'new', load: () => import('./pages/NewPage') },
    { path: 'open', load: () => import('./pages/OpenPage') },
    { path: 'lists', load: () => import('./pages/ListsPage') },
    { path: 'memories', load: () => import('./pages/MemoriesPage') },
    { path: 'follow', load: () => import('./pages/FollowPage') },
    { path: 'item/:id', load: () => import('./pages/ItemPage') },
    { path: 'item/:id/share', load: () => import('./pages/SharePage') },
  ],
  find: async () => [
    { title: t('moments.name'), detail: t('moments.description'), to: '/moments', words: 'social media facebook instagram share family news post' },
    { title: t('moments.new'), detail: t('moments.name'), to: '/moments/new', words: 'share post photo ask help offer' },
    { title: t('moments.follow'), detail: t('moments.follow.intro'), to: '/moments/follow', words: 'twitter bluesky mastodon public voices follow' },
    { title: t('moments.memories'), detail: t('moments.name'), to: '/moments/memories', words: 'memories photos years ago' },
  ],
  strings,
  stores: { moments: 'standard', replies: 'standard', lists: 'standard', voices: 'standard', pages: 'standard', prefs: 'standard' },
  notExported: ['pages'],
};

export default module;
